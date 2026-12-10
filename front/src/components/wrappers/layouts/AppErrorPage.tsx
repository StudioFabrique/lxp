import { useContext, useState } from "react";
import { isRouteErrorResponse } from "react-router";
import { ThemeContext } from "../../../store/ThemeProvider";
import { Copy, Check, AlertTriangle, RotateCw } from "lucide-react";
import AuthAnimatedLogo from "../../../features/auth/components/AuthAnimatedLogo";
import AuthLogoCaption from "../../../features/auth/components/AuthLogoCaption";
import LoginRightColumn from "../../../features/auth/components/LoginRightColumn";
import { useAuthBackground } from "../../../features/auth/hooks/useAuthBackground";

export const AppErrorPage = ({ error }: { error: unknown }) => {
  const { theme } = useContext(ThemeContext);
  const [isCopied, setIsCopied] = useState(false);
  const { background, isFailed } = useAuthBackground(theme);

  let statusCode = "";
  let title = "Une erreur inattendue est survenue";
  let message =
    "Nous sommes désolés, un problème technique empêche l'affichage de cette page.";

  if (isRouteErrorResponse(error)) {
    statusCode = error.status.toString();
    if (error.status === 404) {
      title = "Page introuvable";
      message =
        "La ressource que vous recherchez n'existe pas ou a été déplacée.";
    } else if (error.status === 401 || error.status === 403) {
      title = "Accès non autorisé";
      message =
        "Vous ne disposez pas des droits nécessaires pour consulter cette ressource.";
    } else if (error.status === 500) {
      title = "Erreur serveur";
      message = "Une erreur interne s'est produite sur le serveur.";
    } else if (error.status === 503) {
      title = "Service indisponible";
      message =
        "Le service est temporairement indisponible. Veuillez réessayer ultérieurement.";
    }
  }

  // Préparation de la chaîne de caractères technique pour l'affichage et la copie
  let errorDetails: string;
  if (isRouteErrorResponse(error)) {
    errorDetails = `[${error.status}] ${error.statusText}\n${JSON.stringify(error.data, null, 2)}`;
  } else if (error instanceof Error) {
    errorDetails = error.stack || error.message;
  } else {
    errorDetails = JSON.stringify(error, null, 2) ?? String(error);
  }

  // Fonction de copie dans le presse-papiers
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(errorDetails);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    } catch (err) {
      console.error("Échec de la copie :", err);
    }
  };

  return (
    // Mise en page de la connexion, reprise sans ses dépendances au routeur : il peut être la cause de l'erreur.
    <div className="flex min-h-screen w-full bg-base-100 py-12 font-inter">
      <div className="grid w-full grid-cols-1 overflow-x-clip lg:grid-cols-2">
        <div className="flex min-h-[calc(100vh-6rem)] w-full flex-col items-center px-8">
          <div className="flex w-full max-w-100 flex-col">
            <div className="mb-8 flex select-none flex-col items-center gap-2">
              <div className="mt-6 sm:mt-12">
                <AuthAnimatedLogo />
              </div>
              <AuthLogoCaption />
            </div>

            <main className="flex flex-col items-center gap-4 text-center">
              <AlertTriangle
                className="size-12 stroke-[1.5] text-error"
                aria-hidden="true"
              />
              {statusCode ? (
                <p className="text-3xl font-light tracking-widest text-base-content/80">
                  {statusCode}
                </p>
              ) : null}
              <h1 className="text-2xl font-bold text-base-content">{title}</h1>
              <p className="text-sm leading-relaxed text-base-content/70">
                {message}
              </p>
              <div className="mt-2 flex w-full flex-col gap-3">
                <button
                  type="button"
                  onClick={() => window.location.reload()}
                  className="btn btn-primary w-full"
                >
                  <RotateCw className="size-4" aria-hidden="true" />
                  Actualiser la page
                </button>
                <a href="/" className="btn btn-outline btn-primary w-full">
                  Retour à l'accueil
                </a>
              </div>

              {/* Accordéon technique avec bouton Copier */}
              <div className="collapse collapse-arrow w-full rounded-xl border border-base-300 bg-base-200 text-left">
                <input
                  type="checkbox"
                  className="peer"
                  aria-label="Afficher les détails techniques"
                />
                <div className="collapse-title min-h-0 py-3 text-sm font-semibold text-base-content/70 peer-checked:text-base-content">
                  Afficher les détails techniques
                </div>
                <div className="collapse-content">
                  <div className="relative">
                    <button
                      type="button"
                      onClick={handleCopy}
                      className="btn btn-ghost btn-xs btn-square absolute right-2 top-2 z-10 text-base-content/60 transition-colors hover:bg-base-300 hover:text-base-content"
                      aria-label="Copier l'erreur"
                      title="Copier les détails"
                    >
                      {isCopied ? (
                        <Check className="h-4 w-4 text-success" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </button>
                    <pre className="max-h-48 overflow-auto whitespace-pre-wrap rounded-lg border border-base-300 bg-base-100 p-3 pr-10 font-mono text-xs text-base-content/80">
                      {errorDetails}
                    </pre>
                  </div>
                </div>
              </div>
            </main>
          </div>
        </div>

        <div className="hidden min-w-0 overflow-hidden lg:block">
          <LoginRightColumn background={background} isFailed={isFailed} />
        </div>
      </div>
    </div>
  );
};
