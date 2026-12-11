import type { Response } from "express";
import type CustomRequest from "../../utils/interfaces/express/custom-request.ts";
import fs from "node:fs";
import { getUserEmail } from "../../models/user/get-user-email.ts";
import { sendInstanceTemplateTestEmail } from "../../services/mailer.ts";
import {
  hasInstanceLogo,
  emailTemplateIds,
  instanceLogoPath,
  readInstanceSettings,
  parseRoleLabels,
  writeInstanceSettings,
} from "../../services/instance-settings.ts";
import { syncSystemRoleLabels } from "../../models/permission/sync-system-role-labels.ts";

const allowedThemes = new Set([
  "classic",
  "ocean",
  "linen",
  "sage",
  "lavender",
  "sunrise",
  "glacier",
  "sand",
  "classic-dark",
  "aurora",
  "ember",
  "abyss",
  "graphite",
  "plum",
  "moss",
  "cobalt",
  "pearl", "mint", "blossom", "sky", "lemon", "clay", "ice", "paper",
  "midnight", "forest-night", "coffee", "amethyst", "storm", "wine", "teal-night", "obsidian",
]);

const lightThemes = new Set([
  "classic", "ocean", "linen", "sage", "lavender", "sunrise", "glacier", "sand",
  "pearl", "mint", "blossom", "sky", "lemon", "clay", "ice", "paper",
]);
const darkThemes = new Set([...allowedThemes].filter((theme) => !lightThemes.has(theme)));

export async function httpGetInstanceSettings(
  _req: CustomRequest,
  res: Response,
) {
  const [settings, hasLogo] = await Promise.all([
    readInstanceSettings(),
    hasInstanceLogo(),
  ]);
  res.json({ ...settings, hasLogo });
}

export async function httpPutInstanceSettings(
  req: CustomRequest,
  res: Response,
) {
  const { name } = req.body ?? {};
  const currentSettings = await readInstanceSettings();

  if (
    typeof name !== "string" ||
    name.trim().length < 1 ||
    name.trim().length > 80
  ) {
    return res.status(400).json({
      message: "Le nom de l’organisme est obligatoire (80 caractères maximum).",
    });
  }

  const website = req.body?.website ?? currentSettings.website;
  if (typeof website !== "string" || website.length > 2048) {
    return res.status(400).json({ message: "L’adresse du site internet est invalide." });
  }
  const trimmedWebsite = website.trim();
  if (trimmedWebsite) {
    try {
      const parsedWebsite = new URL(trimmedWebsite);
      if (!['http:', 'https:'].includes(parsedWebsite.protocol)) throw new Error("Protocole non autorisé");
    } catch {
      return res.status(400).json({
        message: "Saisissez une adresse de site complète commençant par http:// ou https://.",
      });
    }
  }

  const emailTemplate = req.body?.emailTemplate ?? currentSettings.emailTemplate;
  if (!emailTemplateIds.includes(emailTemplate)) {
    return res.status(400).json({ message: "Le template d’e-mail sélectionné est invalide." });
  }

  let enabledThemes: unknown;
  try {
    enabledThemes = JSON.parse(req.body?.enabledThemes ?? "");
  } catch {
    enabledThemes = null;
  }
  if (
    !Array.isArray(enabledThemes) ||
    enabledThemes.some((theme) => typeof theme !== "string" || !allowedThemes.has(theme)) ||
    !enabledThemes.some((theme) => lightThemes.has(theme)) ||
    !enabledThemes.some((theme) => darkThemes.has(theme))
  ) {
    return res
      .status(400)
      .json({ message: "Sélectionnez au moins un thème clair et un thème sombre." });
  }

  const roleLabels = parseRoleLabels(req.body?.roleLabels, currentSettings.roleLabels);
  if ("error" in roleLabels) {
    return res.status(400).json({ message: roleLabels.error });
  }

  const settings = {
    name: name.trim(),
    website: trimmedWebsite,
    setupCompleted:
      req.body?.setupCompleted === "true"
        ? true
        : currentSettings.setupCompleted,
    enabledThemes: [...new Set(enabledThemes as string[])],
    emailTemplate,
    roleLabels: roleLabels.labels,
  };

  // Les rôles sont mis à jour avant le fichier : l'opération est idempotente,
  // un nouvel enregistrement répare donc un échec survenu entre les deux.
  if (req.body?.roleLabels !== undefined) {
    await syncSystemRoleLabels(settings.roleLabels);
  }
  await writeInstanceSettings(settings);

  if (req.body?.deleteLogo === "true" && !req.file) {
    await fs.promises.rm(instanceLogoPath, { force: true });
  }

  res.json({ ...settings, hasLogo: await hasInstanceLogo() });
}

/** Ajoute un thème sans toucher aux autres paramètres de l'instance. */
export async function httpPostInstanceTheme(
  req: CustomRequest,
  res: Response,
) {
  const theme: unknown = req.body?.theme;
  if (typeof theme !== "string" || !allowedThemes.has(theme)) {
    return res.status(400).json({ message: "Le thème sélectionné est invalide." });
  }

  const currentSettings = await readInstanceSettings();
  const settings = {
    ...currentSettings,
    enabledThemes: [...new Set([...currentSettings.enabledThemes, theme])],
  };
  await writeInstanceSettings(settings);

  res.json({ ...settings, hasLogo: await hasInstanceLogo() });
}

export async function httpPostInstanceTemplateTestEmail(
  req: CustomRequest,
  res: Response,
) {
  const email = await getUserEmail(req.auth?.userId);
  if (!email) {
    return res.status(404).json({ message: "L’adresse e-mail du compte est introuvable." });
  }

  await sendInstanceTemplateTestEmail(email);
  res.json({ message: `L’e-mail de test a été envoyé à ${email}.` });
}
