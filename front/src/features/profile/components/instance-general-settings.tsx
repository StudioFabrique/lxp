import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  instanceIdentitySchema,
  instanceThemesSchema,
  instanceEmailSchema,
} from "../schemas/instance-schema";
import { useFormField } from "../../../components/form/useFormField";
import { showFormErrors } from "../../../components/form/form-errors";
import { useContext, useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Eye, LoaderCircle, Plus, Settings, X } from "lucide-react";
import toast from "react-hot-toast";
import Header from "../../../components/headers/Header";
import BoxWrapper from "../../../components/wrappers/BoxWrapper";
import { type TemporaryImage } from "../../../components/UI/image-file-upload/image-file-upload";
import InstanceLogoControls from "../../../components/UI/instance-logo-controls";
import { INSTANCE_LOGO, INSTANCE_LOGO_COLOR } from "../../../config/urls";
import {
  darkThemes,
  defaultEnabledThemes,
  lightThemes,
  themeLabels,
} from "../../../config/themes";
import { getApiErrorMessage } from "../../../utils/helpers/api-error-message";
import { ThemeContext } from "../../../store/ThemeProvider";
import { profileApi, type InstanceSettings } from "../api/profile.api";
import EmailTemplateSettings, {
  type EmailTemplateId,
} from "./email-template-settings";
import { cn } from "../../../utils/cn";
import { storeThemePreference } from "../../../utils/helpers/store-theme-preference";
import RoleLabelsSettings from "./role-labels-settings";
import { profileKeys } from "../api/profile.keys";
import {
  resolveRoleLabels,
  type RoleLabels,
} from "../../role/helpers/role-labels";
import { formatNumber } from "../../../utils/helpers/format-number";
import ModifiedIndicator from "../../../components/form/ModifiedIndicator";
import DisabledReason from "../../../components/UI/disabled-reason";
import { NO_CHANGES_REASON } from "../../../components/form/save-block-reasons";
import { emailTemplates } from "./email-template-settings.utils";
import { confirmChanges } from "../../../components/UI/changes-confirmation/confirm-changes";
import { describeChanges } from "../../../components/UI/changes-confirmation/describe-changes";

const emptySettings: InstanceSettings = {
  name: "",
  website: "",
  setupCompleted: true,
  hasLogo: false,
  enabledThemes: [...defaultEnabledThemes],
  emailTemplate: "minimal",
};

const defaultBackgroundColor = "#ffffff";
const validBackgroundColor = /^#[0-9a-f]{6}$/i;

/** Thèmes actifs montrés par famille avant « Afficher plus ». */
const VISIBLE_THEMES_COUNT = 4;

export default function InstanceGeneralSettings() {
  const { chooseTheme, availableLightThemes, availableDarkThemes } =
    useContext(ThemeContext);
  const queryClient = useQueryClient();
  const [initialSettings, setInitialSettings] = useState(emptySettings);

  const identityForm = useForm({
    resolver: zodResolver(instanceIdentitySchema),
    defaultValues: { name: "", website: "", color: defaultBackgroundColor },
  });
  const themesForm = useForm({
    resolver: zodResolver(instanceThemesSchema),
    defaultValues: { enabledThemes: [...defaultEnabledThemes] },
  });
  const emailForm = useForm({
    resolver: zodResolver(instanceEmailSchema),
    defaultValues: { emailTemplate: "minimal" as EmailTemplateId },
  });
  const [name, setName] = useFormField(identityForm, "name");
  const [website, setWebsite] = useFormField(identityForm, "website");
  const [enabledThemes, setEnabledThemes] = useFormField(
    themesForm,
    "enabledThemes",
  );
  const settings = { ...initialSettings, name, website, enabledThemes };

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isSendingTestEmail, setIsSendingTestEmail] = useState(false);
  const [isEmailTemplateModalOpen, setIsEmailTemplateModalOpen] =
    useState(false);
  const websiteError = identityForm.formState.errors.website?.message ?? "";
  const [draftEmailTemplate, setDraftEmailTemplate] = useFormField(
    emailForm,
    "emailTemplate",
  );
  // Familles dont tous les thèmes actifs sont affichés.
  const [expandedThemeModes, setExpandedThemeModes] = useState<string[]>([]);
  const [themeDrawerMode, setThemeDrawerMode] = useState<
    "light" | "dark" | null
  >(null);
  const [previewedTheme, setPreviewedTheme] = useState<string | null>(null);
  const themeBeforePreview = useRef<string | null>(null);
  const [logo, setLogo] = useState<TemporaryImage>({
    file: null,
    url: INSTANCE_LOGO,
  });
  const [hasLogo, setHasLogo] = useState(false);
  const [deleteLogo, setDeleteLogo] = useState(false);
  const [backgroundColor, setBackgroundColor] = useFormField(
    identityForm,
    "color",
  );
  const [initialBackgroundColor, setInitialBackgroundColor] = useState(
    defaultBackgroundColor,
  );

  const { reset: resetIdentity, getValues: identityValues } = identityForm;
  const { reset: resetThemes } = themesForm;
  const { reset: resetEmail } = emailForm;

  useEffect(() => {
    profileApi.queries
      .getInstanceSettings()
      .then((data) => {
        resetIdentity({
          name: data.name,
          website: data.website,
          color: identityValues("color"),
        });
        resetThemes({ enabledThemes: data.enabledThemes });
        resetEmail({ emailTemplate: data.emailTemplate });
        setInitialSettings(data);
      })
      .catch(() =>
        toast.error("Les paramètres de l’instance sont indisponibles."),
      )
      .finally(() => setIsLoading(false));

    const abortController = new AbortController();
    fetch(INSTANCE_LOGO_COLOR, {
      cache: "no-store",
      signal: abortController.signal,
    })
      .then((response) =>
        response.ok ? response.text() : defaultBackgroundColor,
      )
      .then((color) => {
        const savedColor = color.trim();
        if (validBackgroundColor.test(savedColor)) {
          setBackgroundColor(savedColor);
          setInitialBackgroundColor(savedColor);
        }
      })
      .catch(() => undefined);

    return () => abortController.abort();
  }, [
    resetIdentity,
    identityValues,
    resetThemes,
    resetEmail,
    setBackgroundColor,
  ]);

  // Les cartes du bas s'enregistrent à part, avec les valeurs déjà enregistrées :
  // elles attendent que les modifications du haut de page le soient.
  const hasUnsavedChanges =
    !isLoading &&
    (name !== initialSettings.name ||
      website !== initialSettings.website ||
      backgroundColor.toLowerCase() !== initialBackgroundColor.toLowerCase() ||
      enabledThemes.length !== initialSettings.enabledThemes.length ||
      enabledThemes.some(
        (theme) => !initialSettings.enabledThemes.includes(theme),
      ) ||
      logo.file !== null ||
      deleteLogo);
  const blockedReason = hasUnsavedChanges
    ? "Veuillez sauvegarder vos changements apportés plus haut"
    : undefined;

  // Un thème appliqué avant d'être enregistré n'a pas été mémorisé : sans cela,
  // le rechargement qui suit la sauvegarde reviendrait à l'ancien thème.
  const keepAppliedTheme = (savedThemes: readonly string[]) => {
    const applied = document.documentElement.getAttribute("data-theme");
    if (
      !applied ||
      !savedThemes.includes(applied) ||
      availableLightThemes.includes(applied) ||
      availableDarkThemes.includes(applied)
    ) {
      return;
    }
    storeThemePreference(
      applied,
      lightThemes.some((theme) => theme === applied) ? "light" : "dark",
    );
  };

  const save = async (
    scope: "general" | "email" | "roles",
    roleLabels?: RoleLabels,
  ): Promise<boolean> => {
    if (isSaving || isLoading) return false;
    if (scope === "general") {
      // Les deux formulaires sont validés avant l'écriture : aucune sauvegarde partielle.
      const [identityValid, themesValid] = await Promise.all([
        identityForm.trigger(),
        themesForm.trigger(),
      ]);
      if (!identityValid || !themesValid) {
        showFormErrors(
          identityValid
            ? themesForm.formState.errors
            : identityForm.formState.errors,
        );
        return false;
      }
    } else if (scope === "email" && !(await emailForm.trigger())) {
      showFormErrors(emailForm.formState.errors);
      return false;
    }
    const identity =
      scope === "general"
        ? instanceIdentitySchema.parse(identityForm.getValues())
        : { ...initialSettings, color: initialBackgroundColor };
    if (scope === "general") {
      const themeNames = {
        label: "Thèmes accessibles",
        format: (value: unknown) =>
          (value as string[]).map((theme) => themeLabels[theme] ?? theme).join(", "),
      };
      const changes = describeChanges(
        { ...initialSettings, color: initialBackgroundColor },
        { ...identity, enabledThemes },
        {
          name: "Nom de l’organisme",
          website: "Site internet",
          color: "Couleur de fond du logo",
          enabledThemes: themeNames,
        },
      );
      if (logo.file) changes.push({ label: "Nouveau logo" });
      if (deleteLogo) changes.push({ label: "Suppression du logo" });
      if (!(await confirmChanges(changes))) return false;
    } else if (scope === "email") {
      const changes = describeChanges(
        initialSettings,
        { emailTemplate: draftEmailTemplate },
        {
          emailTemplate: {
            label: "Template de l’e-mail",
            format: (id) =>
              emailTemplates.find((template) => template.id === id)?.name,
          },
        },
      );
      if (!(await confirmChanges(changes))) return false;
    }
    setIsSaving(true);
    try {
      const payload = new FormData();
      payload.append("name", identity.name);
      payload.append("website", identity.website);
      payload.append(
        "enabledThemes",
        JSON.stringify(
          scope === "general"
            ? settings.enabledThemes
            : initialSettings.enabledThemes,
        ),
      );
      payload.append("color", identity.color);
      payload.append("deleteLogo", String(scope === "general" && deleteLogo));
      payload.append(
        "emailTemplate",
        scope === "email" ? draftEmailTemplate : initialSettings.emailTemplate,
      );
      if (scope === "general" && logo.file) payload.append("image", logo.file);
      // Seule la modale des rôles envoie les libellés : les autres enregistrements les conservent.
      if (scope === "roles" && roleLabels) {
        payload.append("roleLabels", JSON.stringify(roleLabels));
      }

      const updatedSettings =
        await profileApi.mutations.updateInstanceSettings(payload);
      if (scope === "email") {
        setInitialSettings(updatedSettings);
        setDraftEmailTemplate(updatedSettings.emailTemplate);
        setIsEmailTemplateModalOpen(false);
        toast.success("Le template d’e-mail a été mis à jour.");
      } else if (scope === "roles") {
        setInitialSettings(updatedSettings);
        // Les écrans qui affichent un rôle relisent les libellés enregistrés.
        await queryClient.invalidateQueries({
          queryKey: profileKeys.instanceSettings(),
        });
        toast.success("Les noms des rôles ont été mis à jour.");
      } else {
        keepAppliedTheme(updatedSettings.enabledThemes);
        window.location.reload();
      }
      return true;
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, "L’enregistrement a échoué."));
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  const toggleAvailableTheme = (
    theme: string,
    modeThemes: readonly string[],
  ) => {
    const isEnabled = enabledThemes.includes(theme);
    if (
      isEnabled &&
      modeThemes.filter((item) => enabledThemes.includes(item)).length === 1
    ) {
      toast.error("Conservez au moins un thème dans chaque mode.");
      return;
    }
    setEnabledThemes(
      isEnabled
        ? enabledThemes.filter((item) => item !== theme)
        : [...enabledThemes, theme],
    );
  };

  const openThemeDrawer = (mode: "light" | "dark") => {
    themeBeforePreview.current =
      document.documentElement.getAttribute("data-theme");
    setPreviewedTheme(null);
    setThemeDrawerMode(mode);
  };

  const closeThemeDrawer = () => {
    if (themeBeforePreview.current) {
      document.documentElement.setAttribute(
        "data-theme",
        themeBeforePreview.current,
      );
    }
    themeBeforePreview.current = null;
    setPreviewedTheme(null);
    setThemeDrawerMode(null);
  };

  // Un thème ajouté mais non enregistré n'est pas encore disponible dans le
  // ThemeProvider : on l'applique en aperçu temporaire sans le mémoriser.
  const applyTheme = (theme: string, mode: "light" | "dark") => {
    const savedThemes =
      mode === "light" ? availableLightThemes : availableDarkThemes;
    if (savedThemes.includes(theme)) {
      chooseTheme(theme, mode);
      return;
    }
    themeBeforePreview.current ??=
      document.documentElement.getAttribute("data-theme");
    document.documentElement.setAttribute("data-theme", theme);
  };

  const previewTheme = (theme: string) => {
    document.documentElement.setAttribute("data-theme", theme);
    setPreviewedTheme(theme);
  };

  const sendTestEmail = async () => {
    setIsSendingTestEmail(true);
    try {
      const { message } =
        await profileApi.mutations.sendInstanceTemplateTestEmail();
      toast.success(message);
    } catch (error: unknown) {
      toast.error(
        getApiErrorMessage(error, "L’e-mail de test n’a pas pu être envoyé."),
      );
    } finally {
      setIsSendingTestEmail(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <Header
        title="Paramètres de l’instance"
        description="Personnalisez l’identité et l’accueil de votre organisme."
        icon={Settings}
      >
        <DisabledReason reason={!isLoading && !hasUnsavedChanges ? NO_CHANGES_REASON : undefined} position="left">
<button
          type="button"
          className="btn btn-primary min-w-32 normal-case"
          data-chatbot-target="instance-save"
          disabled={isLoading || isSaving || !hasUnsavedChanges}
          onClick={() => void save("general")}
        >
          {isSaving && <LoaderCircle className="h-4 w-4 animate-spin" />}
          {isSaving ? "Sauvegarde…" : "Tout sauvegarder"}
        </button>
</DisabledReason>
      </Header>
      <div className="flex flex-col gap-4">
        <BoxWrapper className="h-auto gap-6 overflow-visible">
          <form
            className="flex h-full flex-col gap-6"
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              void save("general");
            }}
          >
            <div>
              <h2 className="text-lg font-bold">Identité de l’organisme</h2>
              <p className="text-sm text-base-content/70">
                Personnalisez le nom, le logo et son fond d’affichage.
              </p>
            </div>

            <fieldset
              disabled={isLoading || isSaving}
              className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]"
            >
              <div className="flex min-w-0 flex-col gap-6">
              <label className="flex flex-col gap-2">
                <span className="text-sm font-bold">
                  Nom de l’organisme *
                  <ModifiedIndicator when={!isLoading && name !== initialSettings.name} previous={initialSettings.name} />
                </span>
                <input
                  aria-invalid={Boolean(identityForm.formState.errors.name)}
                  className="input input-bordered w-full max-w-xl focus:outline-none"
                  value={settings.name}
                  maxLength={80}
                  onChange={(event) => setName(event.target.value)}
                />
              </label>

              <label className="flex flex-col gap-2">
                <span className="text-sm font-bold">
                  Site internet{" "}
                  <span className="font-normal text-base-content/60">
                    (optionnel)
                  </span>
                  <ModifiedIndicator when={!isLoading && website !== initialSettings.website} previous={initialSettings.website} />
                </span>
                <input
                  type="text"
                  inputMode="url"
                  autoComplete="url"
                  aria-invalid={Boolean(websiteError)}
                  aria-describedby={
                    websiteError ? "instance-website-error" : undefined
                  }
                  className={cn(
                    "input input-bordered w-full max-w-xl focus:outline-none",
                    websiteError && "input-error",
                  )}
                  value={settings.website}
                  maxLength={2048}
                  placeholder="https://www.exemple.fr"
                  onChange={(event) => {
                    identityForm.clearErrors("website");
                    setWebsite(event.target.value);
                  }}
                />
                {websiteError && (
                  <span
                    id="instance-website-error"
                    className="text-sm text-error"
                  >
                    {websiteError}
                  </span>
                )}
              </label>

              </div>

              <div className="w-full max-w-sm justify-self-center lg:justify-self-end">
                <InstanceLogoControls
                  temporaryImage={logo}
                  optional
                  onSetTemporaryImage={(image) => {
                    setLogo(image);
                    setDeleteLogo(false);
                  }}
                  backgroundColor={backgroundColor}
                  onBackgroundColorChange={setBackgroundColor}
                  onPreviewAvailabilityChange={setHasLogo}
                  onRemove={
                    hasLogo && !deleteLogo
                      ? () => {
                          setLogo({ file: null, url: null });
                          setHasLogo(false);
                          setDeleteLogo(true);
                        }
                      : undefined
                  }
                  helpText="JPG ou PNG, 500 Ko maximum"
                  labelAddon={
                    <ModifiedIndicator
                      when={
                        logo.file !== null ||
                        deleteLogo ||
                        backgroundColor.toLowerCase() !==
                          initialBackgroundColor.toLowerCase()
                      }
                    />
                  }
                />
              </div>
            </fieldset>
          </form>
        </BoxWrapper>

        <BoxWrapper className="h-auto gap-6 overflow-visible">
          <form
            className="flex h-full flex-col gap-6"
            onSubmit={(event) => {
              event.preventDefault();
              void save("general");
            }}
          >
            <div>
              <h2 className="text-lg font-bold">
                Personnalisation de l’interface
              </h2>
              <p className="text-sm text-base-content/70">
                Choisissez les thèmes accessibles à tous les utilisateurs de
                l’instance.
              </p>
            </div>

            <fieldset
              disabled={isLoading || isSaving}
              className="flex flex-col gap-5"
            >
              {(
                [
                  ["light", "Thèmes clairs", lightThemes],
                  ["dark", "Thèmes sombres", darkThemes],
                ] as const
              ).map(([mode, label, themeList]) => {
                const enabledThemes = themeList.filter((theme) =>
                  settings.enabledThemes.includes(theme),
                );
                return (
                  <section key={mode}>
                    <div className="mb-3 flex items-center justify-between gap-3">
                      <h3 className="text-sm font-bold">
                        {label} *
                        <ModifiedIndicator
                          previous={themeList.filter((theme) => initialSettings.enabledThemes.includes(theme)).map((theme) => themeLabels[theme] ?? theme)}
                          when={
                            !isLoading &&
                            themeList.some(
                              (theme) =>
                                settings.enabledThemes.includes(theme) !==
                                initialSettings.enabledThemes.includes(theme),
                            )
                          }
                        />
                      </h3>
                      <span className="badge badge-ghost text-xs">
                        {formatNumber(enabledThemes.length)} actifs
                      </span>
                    </div>

                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
                      {(expandedThemeModes.includes(mode)
                        ? enabledThemes
                        : enabledThemes.slice(0, VISIBLE_THEMES_COUNT)
                      ).map((theme) => (
                        <div
                          key={theme}
                          data-theme={theme}
                          className="group relative flex min-w-0 cursor-pointer items-center gap-3 rounded-xl border border-primary bg-base-300 p-3 text-left shadow-sm transition hover:-translate-y-0.5"
                        >
                          <button
                            type="button"
                            aria-label={`Appliquer le thème ${themeLabels[theme] ?? theme}`}
                            onClick={() => applyTheme(theme, mode)}
                            className="absolute inset-0 cursor-pointer rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                          />
                          <span className="pointer-events-none flex size-9 shrink-0 overflow-hidden rounded-full ring-1 ring-base-content/20">
                            <span className="h-full w-1/2 bg-primary" />
                            <span className="h-full w-1/2 bg-secondary" />
                          </span>
                          <span className="pointer-events-none min-w-0 flex-1">
                            <span className="block truncate text-sm font-semibold text-base-content">
                              {themeLabels[theme] ?? theme}
                            </span>
                          </span>
                          <button
                            type="button"
                            aria-label={`Retirer le thème ${themeLabels[theme] ?? theme}`}
                            onClick={() =>
                              toggleAvailableTheme(theme, themeList)
                            }
                            className="btn btn-ghost btn-xs btn-circle relative z-10 shrink-0 opacity-0 transition-opacity focus-visible:opacity-100 group-hover:opacity-100 group-focus-within:opacity-100"
                          >
                            <X className="size-4" aria-hidden="true" />
                          </button>
                        </div>
                      ))}

                      <button
                        type="button"
                        aria-expanded={themeDrawerMode === mode}
                        aria-controls="theme-drawer-panel"
                        onClick={() => openThemeDrawer(mode)}
                        className="flex min-h-16 items-center justify-center gap-2 rounded-xl border border-dashed border-base-content/30 bg-base-200/50 p-3 text-sm font-semibold text-base-content/70 transition hover:border-primary hover:bg-base-200 hover:text-primary"
                      >
                        <Plus className="size-5" aria-hidden="true" />
                        Ajouter
                      </button>
                    </div>
                    {enabledThemes.length > VISIBLE_THEMES_COUNT ? (
                      <div className="mt-2 flex justify-center">
                        <button
                          type="button"
                          className="btn btn-sm btn-ghost text-primary transition hover:scale-105 hover:bg-primary hover:text-primary-content"
                          aria-expanded={expandedThemeModes.includes(mode)}
                          onClick={() =>
                            setExpandedThemeModes((current) =>
                              current.includes(mode)
                                ? current.filter((item) => item !== mode)
                                : [...current, mode],
                            )
                          }
                        >
                          {expandedThemeModes.includes(mode)
                            ? "Afficher moins"
                            : `Afficher plus de thèmes (${formatNumber(enabledThemes.length - VISIBLE_THEMES_COUNT)})`}
                        </button>
                      </div>
                    ) : null}
                  </section>
                );
              })}
            </fieldset>

            <div className="drawer drawer-end">
              <input
                id="theme-drawer"
                type="checkbox"
                className="drawer-toggle"
                checked={themeDrawerMode !== null}
                readOnly
              />
              <div className="drawer-content" />
              <div className="drawer-side z-50">
                <label
                  htmlFor="theme-drawer"
                  aria-label="Fermer le sélecteur de thèmes"
                  className="drawer-overlay"
                  onClick={closeThemeDrawer}
                />
                <aside
                  id="theme-drawer-panel"
                  className="min-h-full w-full max-w-md overflow-y-auto bg-base-100 p-5 text-base-content shadow-2xl"
                >
                  <div className="mb-6 flex items-start justify-between gap-4">
                    <div>
                      <h3 className="text-lg font-bold">
                        Ajouter un thème{" "}
                        {themeDrawerMode === "dark" ? "sombre" : "clair"}
                      </h3>
                      <p className="mt-1 text-sm text-base-content/60">
                        Sélectionnez un thème pour le rendre accessible à tous.
                      </p>
                    </div>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm btn-square shrink-0"
                      aria-label="Fermer le sélecteur de thèmes"
                      onClick={closeThemeDrawer}
                    >
                      <X className="size-4" />
                    </button>
                  </div>

                  {themeDrawerMode &&
                    (() => {
                      const themeList =
                        themeDrawerMode === "light" ? lightThemes : darkThemes;
                      const disabledThemes = themeList.filter(
                        (theme) => !settings.enabledThemes.includes(theme),
                      );

                      return disabledThemes.length > 0 ? (
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          {disabledThemes.map((theme) => (
                            <article
                              key={theme}
                              data-theme={theme}
                              className={cn(
                                "min-w-0 rounded-xl border bg-base-100 p-3 text-left transition",
                                previewedTheme === theme
                                  ? "border-primary ring-2 ring-primary/25"
                                  : "border-base-300",
                              )}
                            >
                              <div className="flex min-w-0 items-center gap-3">
                                <span className="flex size-9 shrink-0 overflow-hidden rounded-full ring-1 ring-base-content/20">
                                  <span className="h-full w-1/2 bg-primary" />
                                  <span className="h-full w-1/2 bg-secondary" />
                                </span>
                                <span className="block min-w-0 truncate text-sm font-semibold text-base-content">
                                  {themeLabels[theme] ?? theme}
                                </span>
                              </div>
                              <div className="mt-3 grid grid-cols-2 gap-2">
                                <button
                                  type="button"
                                  className={cn(
                                    "btn btn-ghost btn-xs gap-1 px-1 normal-case",
                                    previewedTheme === theme && "invisible",
                                  )}
                                  disabled={previewedTheme === theme}
                                  aria-hidden={previewedTheme === theme}
                                  tabIndex={previewedTheme === theme ? -1 : undefined}
                                  onClick={() => previewTheme(theme)}
                                >
                                  <Eye className="size-3.5" />
                                  Prévisualiser
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-primary btn-xs normal-case"
                                  onClick={() =>
                                    toggleAvailableTheme(theme, themeList)
                                  }
                                >
                                  Ajouter
                                </button>
                              </div>
                            </article>
                          ))}
                        </div>
                      ) : (
                        <p className="rounded-xl bg-base-200 px-4 py-8 text-center text-sm text-base-content/60">
                          Tous les thèmes sont déjà accessibles.
                        </p>
                      );
                    })()}
                </aside>
              </div>
            </div>
          </form>
        </BoxWrapper>
      </div>
      <div className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-2">
        <EmailTemplateSettings
          blockedReason={blockedReason}
          selectedTemplate={settings.emailTemplate}
          draftTemplate={draftEmailTemplate}
          instanceName={settings.name}
          website={settings.website}
          hasInstanceLogo={hasLogo || settings.hasLogo}
          instanceColor={backgroundColor}
          isOpen={isEmailTemplateModalOpen}
          isSaving={isSaving}
          isSendingTest={isSendingTestEmail}
          onOpen={() => {
            setDraftEmailTemplate(settings.emailTemplate);
            setIsEmailTemplateModalOpen(true);
          }}
          onClose={() => setIsEmailTemplateModalOpen(false)}
          onSelect={setDraftEmailTemplate}
          onSave={() => void save("email")}
          onSendTest={() => void sendTestEmail()}
        />
        <RoleLabelsSettings
          blockedReason={blockedReason}
          labels={resolveRoleLabels(settings.roleLabels)}
          disabled={isLoading || isSaving}
          onSave={(labels) => save("roles", labels)}
        />
      </div>
    </div>
  );
}
