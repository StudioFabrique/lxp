import { LoaderCircle } from "lucide-react";
import { Link, useLocation } from "react-router";
import {
  type AccountRecoveryMode,
  useResetPassword,
} from "../hooks/useResetPassword";
import ResetPasswordFormEmail from "../components/ResetPasswordFormEmail";
import AuthPageWrapper from "../components/AuthPageWrapper";
import DisabledReason from "../../../components/UI/disabled-reason";

type RecoveryNavigationState = {
  email?: string;
  mode?: AccountRecoveryMode;
  retryAfterSeconds?: number;
};

const ResetPasswordHome = () => {
  const location = useLocation();
  const navigationState = (location.state ?? {}) as RecoveryNavigationState;
  const {
    email,
    setEmail,
    mode,
    changeMode,
    fieldError,
    error,
    isLoading,
    requestSent,
    successMessage,
    retryAfterSeconds,
    handleCheckEmail,
  } = useResetPassword({
    initialEmail: navigationState.email,
    initialMode: navigationState.mode,
    initialRetryAfterSeconds: navigationState.retryAfterSeconds,
  });

  const isActivation = mode === "activation";

  if (requestSent) {
    return (
      <AuthPageWrapper
        title={
          isActivation
            ? "Lien d'activation envoyé"
            : "Lien de récupération envoyé"
        }
      >
        <div className="flex flex-col gap-6 text-center">
          <p className="text-sm text-base-content/70">{successMessage}</p>
          <p className="text-sm text-base-content/70">
            Consultez votre boîte de réception pour poursuivre la procédure.
          </p>
          <Link className="btn btn-outline btn-primary w-full" to="/login">
            Retour à la page de connexion
          </Link>
        </div>
      </AuthPageWrapper>
    );
  }

  let submitLabel = "Envoyer le lien";
  if (retryAfterSeconds > 0) {
    submitLabel = `Nouvel envoi disponible dans ${retryAfterSeconds} s`;
  } else if (isActivation) {
    submitLabel = "Renvoyer le lien d'activation";
  }

  return (
    <AuthPageWrapper
      title={
        isActivation
          ? "Activation du compte"
          : "Réinitialisation du mot de passe"
      }
      description={
        isActivation
          ? "Entrez l'adresse email associée à votre compte pour recevoir un nouveau lien d'activation."
          : "Entrez l'adresse email associée à votre compte pour recevoir un lien de récupération."
      }
    >
      <form className="flex w-full flex-col gap-4" onSubmit={handleCheckEmail}>
        <div className="form-control w-full">
          <ResetPasswordFormEmail
            email={email}
            onChange={setEmail}
            error={fieldError}
          />
        </div>

        {error && <span className="text-sm text-error -mt-2.5">{error}</span>}

        <DisabledReason
          reason={email.trim() ? undefined : "Saisissez votre adresse email"}
          className="w-full flex-col"
        >
          <button
            type="submit"
            disabled={isLoading || retryAfterSeconds > 0 || !email.trim()}
            className="btn btn-primary w-full text-base-100"
          >
            {isLoading ? (
              <>
                <LoaderCircle className="size-4 animate-spin" />
                Envoi en cours...
              </>
            ) : (
              submitLabel
            )}
          </button>
        </DisabledReason>

        {isActivation && (
          <button
            type="button"
            onClick={() => changeMode("reset")}
            className="text-sm text-primary hover:underline transition-all"
          >
            Mot de passe oublié ?
          </button>
        )}

        <div className="text-center mt-2">
          <Link
            to="/login"
            className="text-sm text-base-content hover:underline transition-all"
          >
            Retour à la page de connexion
          </Link>
        </div>
      </form>
    </AuthPageWrapper>
  );
};

export default ResetPasswordHome;
