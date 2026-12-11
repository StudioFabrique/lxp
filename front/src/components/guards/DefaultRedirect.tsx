import { useContext, useEffect, useState } from "react";
import { Navigate } from "react-router";
import { useDemoMode } from "../../store/DemoContext";
import { AuthContext } from "../../store/AuthProvider";
import { onboardingApi } from "../../features/auth/api/onboarding.api";
import AuthIntroLoading from "../../features/auth/components/AuthIntroLoading";

/**
 * Destination par défaut, décidée à l'exécution.
 *
 * Sur l'instance de démonstration, le visiteur n'a pas de compte : `/login` lui
 * présente un formulaire qu'il ne peut pas remplir. Son entrée est `/demo`.
 *
 * Le choix ne peut pas être fait à la construction du bundle, l'image est la
 * même sur toutes les instances, et il attend `isConfigLoaded` : sans cela le
 * premier rendu partirait sur la valeur par défaut, `demoMode: false`, et la
 * redirection vers `/login` serait déjà consommée.
 *
 * Sur une instance sans administrateur, la redirection vise directement
 * `/init` : passer par `/login` ferait apparaître son squelette un instant
 * avant l'animation d'accueil.
 */
export default function DefaultRedirect() {
  const { demoMode, isConfigLoaded } = useDemoMode();
  const { isLoggedIn, isAppInitialized } = useContext(AuthContext);
  const [hasAdmins, setHasAdmins] = useState<boolean | null>(null);
  const isReady = isConfigLoaded && isAppInitialized;
  const needsSetupStatus = isReady && !demoMode && !isLoggedIn;

  useEffect(() => {
    if (!needsSetupStatus) return;
    let active = true;

    onboardingApi
      .getSetupStatus()
      .then((res) => {
        if (active) setHasAdmins(res.hasAdmins);
      })
      // En cas d'échec, `/login` reste la destination, comme dans `LoginGuard`.
      .catch(() => {
        if (active) setHasAdmins(true);
      });

    return () => {
      active = false;
    };
  }, [needsSetupStatus]);

  if (!isReady || (needsSetupStatus && hasAdmins === null)) {
    return (
      <div className="flex min-h-dvh bg-base-100">
        <AuthIntroLoading />
      </div>
    );
  }

  if (demoMode) return <Navigate replace to="/demo" />;

  return <Navigate replace to={needsSetupStatus && !hasAdmins ? "/init" : "/login"} />;
}
