import { LoaderCircle } from "lucide-react";
import { useContext, useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { loginSchema } from "../auth.schema";
import { showFormErrors } from "../../../components/form/form-errors";
import { Link, useLocation } from "react-router";
import { AuthContext } from "../../../store/AuthProvider";
import PasswordVisibilityToggle from "../components/PasswordVisibilityToggle";
import AuthPageWrapper from "../components/AuthPageWrapper";
import AuthOnboardingChatbot from "../components/AuthOnboardingChatbot";
import DisabledReason from "../../../components/UI/disabled-reason";
import { cn } from "../../../utils/cn";

const activatedMessage =
  "Votre compte est activé ! Votre adresse mail est déjà renseignée : saisissez le mot de passe que vous venez de créer, puis cliquez sur « Se connecter ».";

/** E-mail transmis par l'activation du compte ; toute autre valeur de navigation est ignorée. */
const readActivatedEmail = (state: unknown): string => {
  if (typeof state !== "object" || state === null || !("activatedEmail" in state)) return "";
  return typeof state.activatedEmail === "string" ? state.activatedEmail.trim() : "";
};

const Login = () => {
  const {
    isLoading,
    isLoggedIn,
    error,
    login,
    activationRequired,
    activationRetryAfterSeconds,
  } = useContext(AuthContext);
  const activatedEmail = readActivatedEmail(useLocation().state);
  const [submittedEmail, setSubmittedEmail] = useState("");

  const [inputType, setInputType] = useState("password");
  const {
    register,
    handleSubmit,
    setFocus,
    watch,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: activatedEmail, password: "" },
  });
  useEffect(() => {
    if (activatedEmail) setFocus("password");
  }, [activatedEmail, setFocus]);
  const email = watch("email");
  const password = watch("password");
  const missingReason = !email.trim()
    ? !password
      ? "Saisissez votre adresse mail et votre mot de passe"
      : "Saisissez votre adresse mail"
    : !password
      ? "Saisissez votre mot de passe"
      : undefined;
  // La session ouverte, le bouton reste en chargement jusqu'à la redirection.
  const isConnecting = isLoading || isLoggedIn;
  const submitHandler = handleSubmit((values) => {
    if (isConnecting) return;
    setSubmittedEmail(values.email);
    login(values.email, values.password);
  }, showFormErrors);

  const handlePasswordVisibility = () => {
    setInputType((prev) => (prev === "password" ? "text" : "password"));
  };

  return (
    <AuthPageWrapper title="Connectez-vous à votre espace">
      {activatedEmail && (
        <AuthOnboardingChatbot introduction={false} compact message={activatedMessage} />
      )}
      <form className="flex flex-col gap-4" onSubmit={submitHandler}>
        {/* Champ email */}
        <div className="form-control w-full">
          <input
            aria-invalid={Boolean(errors.email)}
            type="email"
            autoComplete="email"
            {...register("email")}
            placeholder="Adresse mail"
            className="input input-lg text-sm px-5 w-full bg-base-200 text-base-content placeholder-base-content/60 border-none focus:outline-none focus:ring-2 focus:ring-primary rounded-lg"
          />
        </div>

        {/* Champ mot de passe */}
        <div className="form-control w-full relative">
          <input
            aria-invalid={Boolean(errors.password)}
            type={inputType}
            autoComplete="current-password"
            {...register("password")}
            placeholder="Mot de passe"
            className="input input-lg text-sm px-5 w-full bg-base-200 text-base-content placeholder-base-content/60 border-none focus:outline-none focus:ring-2 focus:ring-primary rounded-lg pr-12"
          />
          <div className="absolute right-1 top-1/2 -translate-y-1/2 cursor-pointer flex items-center">
            <PasswordVisibilityToggle
              inputType={inputType}
              onPasswordVisibility={handlePasswordVisibility}
            />
          </div>
        </div>

        {/* Message d'erreur : deux lignes réservées (le plus long message) pour que la page ne saute pas */}
        <p role="alert" className="-mt-2.5 min-h-10 text-sm leading-5 text-error">
          {error}
        </p>

        {/* Bouton de soumission */}
        <DisabledReason reason={missingReason} className="w-full flex-col">
          {/* aria-disabled plutôt que disabled pendant la connexion : le bouton garde ses couleurs et le focus. */}
          <button
            type="submit"
            disabled={Boolean(missingReason)}
            aria-disabled={isConnecting || undefined}
            className={cn(
              "btn btn-primary w-full text-base-100 rounded-lg normal-case text-base",
              isConnecting && "cursor-wait",
            )}
          >
            {isConnecting ? (
              <>
                <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
                Connexion…
              </>
            ) : (
              "Se connecter"
            )}
          </button>
        </DisabledReason>

        {activationRequired && (
          <Link
            to="/reset-password"
            state={{
              mode: "activation",
              email: submittedEmail,
              retryAfterSeconds: activationRetryAfterSeconds,
            }}
            className="btn btn-sm btn-outline w-full"
          >
            Compte non activé ?
          </Link>
        )}

        <div className="text-center mt-2">
          <Link
            to="/reset-password"
            className="text-sm text-base-content hover:underline transition-all"
          >
            Mot de passe oublié ?
          </Link>
        </div>
      </form>
    </AuthPageWrapper>
  );
};

export default Login;
