import { useEffect, useState } from "react";
import type User from "../../../utils/interfaces/user";
import { dashboardIAApi } from "../../dashboard-ia/api/dashboardIA.api";
import { learningProfileApi } from "../../learning-profile/learning-profile.api";
import { profileApi } from "../../profile/api/profile.api";
import { staffOnboardingApi } from "../api/staff-onboarding.api";

/** Mêmes conditions que les guards qui, à l'arrivée dans l'application, renvoient vers un accueil. */
const isOnboardingRequired = async (rank: number | undefined) => {
  if (rank === 0) return !(await profileApi.queries.getInstanceSettings()).setupCompleted;
  if (rank === 1) return (await staffOnboardingApi.get()).required;
  if (rank === 2) return (await dashboardIAApi.queries.getDropoutPreferences()).onboardingRequired;
  if (rank === 3) {
    const context = await learningProfileApi.get();
    return context.onboardingRequired && context.shouldAutoRedirect;
  }
  return false;
};

/** Indique si la connexion mène à un onboarding ; `null` tant que la réponse n'est pas connue. */
export function useLeadsToOnboarding(user: User | null | undefined, enabled: boolean) {
  const [leadsToOnboarding, setLeadsToOnboarding] = useState<boolean | null>(null);
  const rank = user?.roles?.[0]?.rank;

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    isOnboardingRequired(rank)
      .then((required) => {
        if (active) setLeadsToOnboarding(Boolean(required));
      })
      // En cas d'échec, on redirige sans animation : le guard d'arrivée gère l'erreur.
      .catch(() => {
        if (active) setLeadsToOnboarding(true);
      });
    return () => {
      active = false;
    };
  }, [enabled, rank]);

  return leadsToOnboarding;
}
