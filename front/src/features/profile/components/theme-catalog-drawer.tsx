import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Eye, X } from "lucide-react";
import { darkThemes, lightThemes, themeLabels } from "../../../config/themes";
import { cn } from "../../../utils/cn";
import ThemePreviewPanel from "./theme-preview-panel";

type Props = {
  /** Famille proposée ; `null` ferme le tiroir. */
  mode: "light" | "dark" | null;
  enabledThemes: readonly string[];
  onAdd: (theme: string) => void;
  onClose: () => void;
  disabled?: boolean;
};

export default function ThemeCatalogDrawer({
  mode,
  enabledThemes,
  onAdd,
  onClose,
  disabled,
}: Readonly<Props>) {
  const [previewedTheme, setPreviewedTheme] = useState<string | null>(null);
  const reduceMotion = useReducedMotion();

  // La prévisualisation est temporaire : la fermeture rétablit le thème d'origine.
  useEffect(() => {
    if (!mode) return;
    const themeBeforePreview =
      document.documentElement.getAttribute("data-theme");
    return () => {
      if (themeBeforePreview) {
        document.documentElement.setAttribute("data-theme", themeBeforePreview);
      }
      setPreviewedTheme(null);
    };
  }, [mode]);

  const previewTheme = (theme: string) => {
    document.documentElement.setAttribute("data-theme", theme);
    setPreviewedTheme(theme);
  };

  const themeList = mode === "dark" ? darkThemes : lightThemes;
  const disabledThemes = themeList.filter(
    (theme) => !enabledThemes.includes(theme),
  );

  // Rendu hors du parent : un ancêtre animé empêcherait le tiroir de couvrir l'écran.
  return createPortal(
    <div className="drawer drawer-end">
      <input
        id="theme-drawer"
        type="checkbox"
        className="drawer-toggle"
        checked={mode !== null}
        readOnly
      />
      <div className="drawer-content" />
      <div className="drawer-side z-50">
        <label
          htmlFor="theme-drawer"
          aria-label="Fermer le sélecteur de thèmes"
          className="drawer-overlay"
          onClick={onClose}
        />
        {/* Les clics à côté des deux panneaux atteignent le voile et ferment le tiroir. */}
        <div className="pointer-events-none flex w-full justify-end">
          {/* Isole l'aperçu d'un parent en `initial={false}`, qui supprimerait son animation d'entrée. */}
          <AnimatePresence>
            {mode && (
              // L'aperçu arrive après le tiroir, pour que l'œil suive une chose à la fois.
              <motion.div
                key="preview"
                className="hidden min-w-0 flex-1 items-center justify-center p-6 lg:flex"
                initial={reduceMotion ? false : { opacity: 0, scale: 0.85 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
              >
                <ThemePreviewPanel theme={previewedTheme} />
              </motion.div>
            )}
          </AnimatePresence>
          <aside
            id="theme-drawer-panel"
            className="pointer-events-auto h-dvh w-full max-w-md shrink-0 overflow-y-auto bg-base-100 p-5 text-base-content shadow-2xl"
          >
            <div className="mb-6 flex items-start justify-between gap-4">
              <div>
                <h3 className="text-lg font-bold">
                  Ajouter un thème {mode === "dark" ? "sombre" : "clair"}
                </h3>
                <p className="mt-1 text-sm text-base-content/60">
                  Sélectionnez un thème pour le rendre accessible à tous.
                </p>
              </div>
              <button
                type="button"
                className="btn btn-ghost btn-sm btn-square shrink-0"
                aria-label="Fermer le sélecteur de thèmes"
                onClick={onClose}
              >
                <X className="size-4" />
              </button>
            </div>

            {mode &&
              (disabledThemes.length > 0 ? (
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
                          className="btn btn-ghost btn-xs gap-1 px-1 normal-case"
                          disabled={previewedTheme === theme}
                          onClick={() => previewTheme(theme)}
                        >
                          <Eye className="size-3.5" />
                          Prévisualiser
                        </button>
                        <button
                          type="button"
                          className="btn btn-primary btn-xs normal-case"
                          disabled={disabled}
                          onClick={() => onAdd(theme)}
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
              ))}
          </aside>
        </div>
      </div>
    </div>,
    document.body,
  );
}
