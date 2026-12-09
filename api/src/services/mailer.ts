// Import des dépendances nécessaires
import { getTemplate } from "../helpers/get-mail-template.ts";
import { badQuery, regexMail } from "../utils/constantes.ts";
import nodemailer from "nodemailer";
import { mailerDisabled } from "../config/mailer-disabled.ts";
import { logger } from "../utils/logs/logger.ts";
import { env } from "../config/env.ts";
import {
  hasInstanceLogo,
  instanceColorPath,
  instanceLogoPath,
  readInstanceSettings,
} from "./instance-settings.ts";
import fs from "node:fs";
import path from "node:path";
import { updatedUser, type UpdatedUserChange } from "../helpers/mail-template/updated-user.ts";
import { passwordChanged } from "../helpers/mail-template/password-changed.ts";
import { notificationMessageHtml } from "../helpers/mail-template/notification-message.ts";
import type { NotificationAlignment } from "../config/notification.ts";
import { renderNotificationText, type NotificationValues } from "../helpers/notification-variables.ts";
import { DROPOUT_SUMMARY_SUBJECT, dropoutSummaryHtml } from "../helpers/mail-template/dropout-summary.ts";
import {
  ANDRIA_FOOTER_LOGO_DARK_CID,
  ANDRIA_FOOTER_LOGO_LIGHT_CID,
  ANDRIA_LOGO_CID,
  type MailContext,
  button,
  escapeHtml,
  formatDisplayTitle,
  instanceBrand,
  instanceHomeUrl,
  layout,
  organizationName,
} from "../helpers/mail-template/shared.ts";

const INSTANCE_LOGO_CID = "instance-logo";

async function mailContext() {
  const settings = await readInstanceSettings();
  const hasLogo = await hasInstanceLogo();
  const color = hasLogo
    ? await fs.promises
        .readFile(instanceColorPath, "utf8")
        .catch(() => "#ffffff")
    : "#ffffff";
  return {
    organizationName: settings.name,
    website: settings.website,
    logoCid: hasLogo ? INSTANCE_LOGO_CID : undefined,
    logoBackgroundColor: color.trim(),
    emailTemplate: settings.emailTemplate,
  } satisfies MailContext;
}

async function instanceLogoAttachment() {
  if (!(await hasInstanceLogo())) return [];
  const file = await fs.promises.open(instanceLogoPath, "r");
  let contentType = "image/jpeg";
  try {
    const header = Buffer.alloc(8);
    await file.read(header, 0, header.length, 0);
    if (
      header
        .subarray(0, 8)
        .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
    ) {
      contentType = "image/png";
    }
  } finally {
    await file.close();
  }
  return [
    {
      filename: "instance-logo.jpeg",
      path: instanceLogoPath,
      cid: INSTANCE_LOGO_CID,
      contentType,
    },
  ];
}

const andriaLogoCandidates = [
  // Image de production : le Dockerfile copie le PNG optimisé avec le serveur compilé.
  path.join(import.meta.dirname, "..", "..", "mail-assets", "andria-logo.png"),
  // Développement et tests : le fichier officiel reste la source de vérité.
  path.join(
    import.meta.dirname,
    "..",
    "..",
    "..",
    "front",
    "src",
    "assets",
    "andria-logo",
    "logo-darkmode-email.png",
  ),
];

const andriaLogoPath = () =>
  andriaLogoCandidates.find((candidate) => fs.existsSync(candidate));

const andriaLogoAttachment = () => {
  const logoPath = andriaLogoPath();
  return logoPath
    ? [
        {
          filename: "andria-logo.png",
          path: logoPath,
          cid: ANDRIA_LOGO_CID,
          contentType: "image/png",
        },
      ]
    : undefined;
};

const andriaFooterLogoAttachment = (_themeMode?: "light" | "dark") => {
  const logoPaths = [
    {
      path: [
        path.join(import.meta.dirname, "..", "..", "mail-assets", "andria-logo-light.png"),
        path.join(import.meta.dirname, "..", "..", "..", "front", "src", "assets", "andria-logo", "logo-lightmode-email.png"),
      ].find((candidate) => fs.existsSync(candidate)),
      cid: ANDRIA_FOOTER_LOGO_LIGHT_CID,
    },
    { path: andriaLogoPath(), cid: ANDRIA_FOOTER_LOGO_DARK_CID },
  ];

  return logoPaths.flatMap(({ path: logoPath, cid }) =>
    logoPath
      ? [{ filename: `${cid}.png`, path: logoPath, contentType: "image/png", cid }]
      : [],
  );
};

/**
 * Transporteur SMTP.
 *
 * `verify()` n'est pas appelé avant chaque envoi : il ouvrirait une connexion
 * complète, connexion, EHLO, authentification, que `sendMail` referait
 * intégralement juste après. L'envoi SMTP reste obligatoire et toute erreur de
 * connexion ou de remise immédiate est propagée par `sendMail`.
 */
// `MAILER_SMTP_PORT` n'est exigé qu'en production, où `config/env.ts` en
// contrôle la présence. Hors production, le port de soumission standard évite le `NaN`
// silencieux que produisait l'ancien `+process.env.MAILER_SMTP_PORT!` quand la
// variable manquait.
const smtpPort = env.MAILER_SMTP_PORT ?? 587;

// Délais courts : les valeurs par défaut de nodemailer (jusqu'à 2 minutes pour la
// connexion) laissaient l'utilisateur devant un chargement sans fin quand le
// serveur SMTP est injoignable, alors que l'envoi est attendu avant de répondre.
const SMTP_CONNECTION_TIMEOUT_MS = 10_000;
const SMTP_GREETING_TIMEOUT_MS = 10_000;
const SMTP_SOCKET_TIMEOUT_MS = 30_000;

const transporter = nodemailer.createTransport({
  host: env.MAILER_SMTP,
  port: smtpPort,
  secure: smtpPort === 465,
  connectionTimeout: SMTP_CONNECTION_TIMEOUT_MS,
  greetingTimeout: SMTP_GREETING_TIMEOUT_MS,
  socketTimeout: SMTP_SOCKET_TIMEOUT_MS,
  auth: {
    user: env.MAILER_EMAIL,
    pass: env.MAILER_PASSWORD,
  },
  tls: {
    rejectUnauthorized: false,
  },
});

/**
 * Envoie un email pour l'activation du compte ou la réinitialisation du mot de passe
 * @param email - Adresse email du destinataire
 * @param token - Token d'authentification
 * @param template - Type de template à utiliser ('activation' ou 'reset')
 */
export async function sendPasswordEmail(
  email: string,
  token: string,
  template: string,
) {
  if (mailerDisabled) return;
  try {
    // Vérification du format de l'email
    if (!regexMail.test(email)) throw { statusCode: 400, message: badQuery };

    // En développement, rediriger vers une adresse email de test
    const destination =
      env.ENVIRONMENT === "development" ? env.MAILER_DEV_RECIPIENT : email;

    // Récupération du template HTML correspondant
    const context = await mailContext();
    const message = getTemplate(template, token, email, context);

    // Envoi de l'email
    const result = await transporter.sendMail({
      from: env.MAILER_FROM,
      to: destination,
      subject:
        template === "reset"
          ? "Réinitialisation de votre mot de passe"
          : "Activation du compte",
      html: message,
      attachments: [
        ...(await instanceLogoAttachment()),
        ...andriaFooterLogoAttachment(),
      ],
    });

    return result;
  } catch (error: any) {
    logger.error("Error sending email:", error);
    if (error.code === "EAUTH") {
      logger.error("Authentication failed. Check your SMTP credentials.");
    }
    throw {
      statusCode: 500,
      message: "Le mail n'a pas pu être envoyé au destinataire",
      error: error.message,
    };
  }
}

/**
 * Informe le titulaire d'une modification de son compte.
 * @param email - Adresse email du destinataire
 * @param changes - Informations modifiées
 * @param modifiedBy - Rôle de l'auteur : jamais son identité
 */
export async function sendUpdatedUserEmail(
  email: string,
  changes: UpdatedUserChange[],
  modifiedBy: "admin" | "self",
) {
  if (mailerDisabled) return;
  if (!regexMail.test(email)) throw { statusCode: 400, message: badQuery };

  // Cette redirection ne concerne que le développement. En production, le
  // message part toujours vers son véritable destinataire.
  if (env.ENVIRONMENT === "development" && !env.MAILER_DEV_RECIPIENT) {
    logger.error(
      "La variable d'environnement MAILER_DEV_RECIPIENT n'est pas définie.",
    );
    return;
  }

  const destination =
    env.ENVIRONMENT === "development" ? env.MAILER_DEV_RECIPIENT : email;

  return transporter.sendMail({
    from: env.MAILER_FROM,
    to: destination,
    subject: "Modification du compte",
    html: updatedUser(changes, modifiedBy, await mailContext()),
    attachments: [
      ...(await instanceLogoAttachment()),
      ...andriaFooterLogoAttachment(),
    ],
  });
}

/**
 * Confirme à son titulaire que le mot de passe de son compte a été modifié.
 * @param email - Adresse email du compte
 */
export async function sendPasswordChangedEmail(email: string) {
  if (mailerDisabled) return;
  if (!regexMail.test(email)) throw { statusCode: 400, message: badQuery };

  if (env.ENVIRONMENT === "development" && !env.MAILER_DEV_RECIPIENT) {
    logger.error(
      "La variable d'environnement MAILER_DEV_RECIPIENT n'est pas définie.",
    );
    return;
  }

  const destination =
    env.ENVIRONMENT === "development" ? env.MAILER_DEV_RECIPIENT : email;

  return transporter.sendMail({
    from: env.MAILER_FROM,
    to: destination,
    subject: "Modification de votre mot de passe",
    html: passwordChanged(new Date(), await mailContext()),
    attachments: [
      ...(await instanceLogoAttachment()),
      ...andriaFooterLogoAttachment(),
    ],
  });
}

/**
 * Confirme à l'ancien titulaire que son compte a été supprimé.
 * @param email - Adresse email du compte supprimé
 */
export async function sendDeletedUserEmail(email: string) {
  if (mailerDisabled) return;
  if (!regexMail.test(email)) throw { statusCode: 400, message: badQuery };

  if (env.ENVIRONMENT === "development" && !env.MAILER_DEV_RECIPIENT) {
    logger.error(
      "La variable d'environnement MAILER_DEV_RECIPIENT n'est pas définie.",
    );
    return;
  }

  const destination =
    env.ENVIRONMENT === "development" ? env.MAILER_DEV_RECIPIENT : email;

  return transporter.sendMail({
    from: env.MAILER_FROM,
    to: destination,
    subject: "Suppression de votre compte",
    html: getTemplate("deleted-user", "", email, await mailContext()),
    attachments: [
      ...(await instanceLogoAttachment()),
      ...andriaFooterLogoAttachment(),
    ],
  });
}

export async function sendInstanceTemplateTestEmail(email: string) {
  if (mailerDisabled) return;
  if (!regexMail.test(email)) throw { statusCode: 400, message: badQuery };

  const destination =
    env.ENVIRONMENT === "development" ? env.MAILER_DEV_RECIPIENT : email;
  const context = await mailContext();
  const name = organizationName(context);
  const message = layout(
    `<h1 style="margin:0 0 16px;font-size:26px;line-height:34px">Votre template est prêt</h1>
    <p style="margin:0">Voici un aperçu réel des e-mails envoyés par <strong>${escapeHtml(name)}</strong>.</p>
    ${button(instanceHomeUrl(), "Accéder au site")}`,
    name,
    instanceBrand(context),
  );

  return transporter.sendMail({
    from: env.MAILER_FROM,
    to: destination,
    subject: `[Test] Template e-mail ${name}`,
    html: message,
    attachments: [
      ...(await instanceLogoAttachment()),
      ...andriaFooterLogoAttachment(),
    ],
  });
}

async function sendAccountEmail(
  email: string,
  token: string,
  template:
    | "email-change"
    | "root-email-verification"
    | "root-account-init"
    | "root-account",
  subject: string,
  themeMode?: "light" | "dark",
) {
  if (mailerDisabled) return;
  if (!regexMail.test(email)) {
    throw { statusCode: 400, message: badQuery };
  }

  const destination =
    env.ENVIRONMENT === "development" ? env.MAILER_DEV_RECIPIENT : email;

  try {
    const isInitialRoot =
      template === "root-email-verification" ||
      template === "root-account-init";
    const context = { ...(await mailContext()), themeMode };
    return await transporter.sendMail({
      from: env.MAILER_FROM,
      to: destination,
      subject,
      html: getTemplate(template, token, email, context),
      attachments: isInitialRoot
        ? andriaLogoAttachment()
        : [
            ...(await instanceLogoAttachment()),
            ...andriaFooterLogoAttachment(themeMode),
          ],
    });
  } catch (error: any) {
    logger.error(`Envoi du mail « ${subject} » impossible`, error);
    throw {
      statusCode: 500,
      message: "Le mail n'a pas pu être envoyé au destinataire",
      error: error?.message,
    };
  }
}

export function sendEmailChangeConfirmation(email: string, token: string) {
  return sendAccountEmail(
    email,
    token,
    "email-change",
    "Validation de votre nouvelle adresse email",
  );
}

export function sendRootEmailVerification(
  email: string,
  token: string,
  themeMode?: "light" | "dark",
) {
  return sendAccountEmail(
    email,
    token,
    "root-email-verification",
    "Activation de votre compte administrateur",
    themeMode,
  );
}

export function sendRootAccountInvitation(
  email: string,
  token: string,
  firstRoot: boolean,
) {
  return sendAccountEmail(
    email,
    token,
    firstRoot ? "root-account-init" : "root-account",
    "Création de votre compte administrateur",
  );
}

export async function sendContentAvailabilityEmail(input: {
  email: string;
  firstname: string;
  formation: string;
  parcours: string[];
  messageId: string;
}) {
  if (mailerDisabled) return;
  if (!regexMail.test(input.email)) throw { statusCode: 400, message: badQuery };
  const destination =
    env.ENVIRONMENT === "development" ? env.MAILER_DEV_RECIPIENT : input.email;
  const dashboardUrl = new URL("student/dashboard", env.FRONT_URL ?? "http://localhost:5173/").toString();
  const context = await mailContext();
  const formation = formatDisplayTitle(input.formation);
  const parcours = input.parcours
    .map((title) => escapeHtml(formatDisplayTitle(title)))
    .join(", ");
  const html = layout(`
    <h1 style="margin:0 0 20px;font-size:24px;line-height:32px">De nouveaux contenus sont disponibles</h1>
    <p>Bonjour ${escapeHtml(input.firstname)},</p>
    <p>La formation <strong>${escapeHtml(formation)}</strong> est désormais accessible.</p>
    <p>Parcours disponibles : ${parcours}</p>
    ${button(dashboardUrl, "Découvrir mes contenus")}
  `, organizationName(context), instanceBrand(context));

  return transporter.sendMail({
    from: env.MAILER_FROM,
    to: destination,
    subject: `Votre formation ${formation} est disponible`,
    messageId: input.messageId,
    html,
    attachments: [
      ...(await instanceLogoAttachment()),
      ...andriaFooterLogoAttachment(),
    ],
  });
}

export async function sendDropoutSummaryEmail(input: {
  email: string;
  groups: { name: string; critical: number }[];
  messageId: string;
}) {
  if (mailerDisabled) return;
  if (!regexMail.test(input.email)) throw { statusCode: 400, message: badQuery };
  const destination = env.ENVIRONMENT === "development" ? env.MAILER_DEV_RECIPIENT : input.email;
  const html = dropoutSummaryHtml(input.groups);
  return transporter.sendMail({
    from: env.MAILER_FROM, to: destination, subject: DROPOUT_SUMMARY_SUBJECT,
    messageId: input.messageId, html,
  });
}

export async function sendFollowUpFormEmail(input: {
  email: string;
  firstname: string;
  parcours: string;
  formId: number;
  messageId: string;
}) {
  if (mailerDisabled) return;
  if (!regexMail.test(input.email)) throw { statusCode: 400, message: badQuery };
  const destination =
    env.ENVIRONMENT === "development" ? env.MAILER_DEV_RECIPIENT : input.email;
  const formUrl = new URL(
    `student/follow-up/${input.formId}`,
    env.FRONT_URL ?? "http://localhost:5173/",
  ).toString();
  const context = await mailContext();
  const parcours = formatDisplayTitle(input.parcours);
  const html = layout(`
    <h1 style="margin:0 0 20px;font-size:24px;line-height:32px">Votre avis sur votre parcours</h1>
    <p>Bonjour ${escapeHtml(input.firstname)},</p>
    <p>Vous avez terminé le parcours <strong>${escapeHtml(parcours)}</strong>. Quelques minutes suffisent pour répondre à son formulaire de suivi.</p>
    ${button(formUrl, "Répondre au formulaire")}
    <p>Si une connexion vous est demandée, vous retrouverez le formulaire sur votre tableau de bord.</p>
  `, organizationName(context), instanceBrand(context));

  return transporter.sendMail({
    from: env.MAILER_FROM,
    to: destination,
    subject: `Votre avis sur le parcours ${parcours}`,
    messageId: input.messageId,
    html,
    attachments: [
      ...(await instanceLogoAttachment()),
      ...andriaFooterLogoAttachment(),
    ],
  });
}

/**
 * Expéditeur d'un message spontané : le prénom et le nom du formateur comme nom affiché,
 * l'adresse restant celle du serveur d'envoi (le domaine n'autorise pas l'envoi au nom d'un tiers).
 */
export function notificationSender(senderName?: string): string | { name: string; address: string } {
  const configured = env.MAILER_FROM ?? "";
  const name = senderName?.replace(/[\r\n"<>]+/g, " ").trim();
  if (!name) return configured;
  const address = /<([^>]+)>/.exec(configured)?.[1] ?? configured.trim();
  return address ? { name, address } : configured;
}

/**
 * Envoie un message spontané à un destinataire, variables remplacées.
 * @param messageId - Identifiant stable : une reprise ne crée pas de doublon chez le fournisseur
 */
export async function sendNotificationEmail({
  email,
  subject,
  body,
  values,
  align,
  messageId,
}: {
  email: string;
  subject: string;
  body: string;
  values: NotificationValues;
  align?: NotificationAlignment;
  messageId: string;
}) {
  if (mailerDisabled) return;
  if (!regexMail.test(email)) throw { statusCode: 400, message: badQuery };
  if (env.ENVIRONMENT === "development" && !env.MAILER_DEV_RECIPIENT) {
    throw new Error("MAILER_DEV_RECIPIENT n'est pas définie.");
  }

  const message = await renderNotificationEmail({ subject, body, values, align });

  return transporter.sendMail({
    from: notificationSender(values.expediteur),
    to: env.ENVIRONMENT === "development" ? env.MAILER_DEV_RECIPIENT : email,
    messageId,
    ...message,
  });
}

/** Objet, HTML et images jointes d'un message spontané : l'envoi et l'aperçu partagent ce rendu. */
async function renderNotificationEmail({
  subject,
  body,
  values,
  align,
}: {
  subject: string;
  body: string;
  values: NotificationValues;
  align?: NotificationAlignment;
}) {
  const context = await mailContext();
  const allValues = { ...values, organisation: organizationName(context) };
  return {
    subject: renderNotificationText(subject, allValues).replace(/[\r\n]+/g, " "),
    html: notificationMessageHtml(renderNotificationText(body, allValues), context, align, values.expediteur),
    attachments: [
      ...(await instanceLogoAttachment()),
      ...andriaFooterLogoAttachment(),
    ],
  };
}

/**
 * Le vrai e-mail sans l'envoyer. Les images jointes (`cid:`) ne sont pas lisibles hors d'un client
 * de messagerie : elles sont intégrées en `data:` pour que l'aperçu s'affiche seul.
 */
export async function previewNotificationEmail(input: {
  subject: string;
  body: string;
  values: NotificationValues;
  align?: NotificationAlignment;
}) {
  const { subject, html, attachments } = await renderNotificationEmail(input);
  let inlined = html;
  for (const { cid, path: file, contentType } of attachments) {
    const image = await fs.promises.readFile(file).catch(() => null);
    if (!image) continue;
    inlined = inlined
      .split(`cid:${cid}`)
      .join(`data:${contentType};base64,${image.toString("base64")}`);
  }
  return { subject, html: inlined };
}
