import { useContext } from "react";
import { useQuery } from "@tanstack/react-query";
import { Navigate, Outlet } from "react-router";
import { AuthContext } from "../../store/AuthProvider";
import { useDemoMode } from "../../store/DemoContext";
import { dashboardIAApi } from "../../features/dashboard-ia/api/dashboardIA.api";
import { staffOnboardingApi } from "../../features/auth/api/staff-onboarding.api";
import AppLoadingSkeleton from "../loaders/AppLoadingSkeleton";
import ErrorStatePlaceholder from "../UI/error-state-placeholder";

export default function StaffOnboardingGate() {
  const { user } = useContext(AuthContext);
  const { demoMode } = useDemoMode();
  const rank = user?.roles?.[0]?.rank;
  const admin = useQuery({ queryKey: ["staff-onboarding"], queryFn: staffOnboardingApi.get, enabled: !demoMode && rank === 1 });
  const teacher = useQuery({ queryKey: ["dropout-preferences"], queryFn: dashboardIAApi.queries.getDropoutPreferences, enabled: !demoMode && rank === 2 });
  if (!demoMode && ((rank === 1 && admin.isPending) || (rank === 2 && teacher.isPending))) return <AppLoadingSkeleton />;
  if (!demoMode && ((rank === 1 && admin.isError) || (rank === 2 && teacher.isError)))
    return <main className="flex min-h-screen flex-col justify-center bg-base-100 px-6">
      <ErrorStatePlaceholder
        title="Impossible de vérifier votre accueil"
        onRetry={() => void (rank === 1 ? admin : teacher).refetch()}
        withBorder={false}
      />
    </main>;
  if (!demoMode && ((rank === 1 && admin.data?.required) || (rank === 2 && teacher.data?.onboardingRequired)))
    return <Navigate to="/staff/onboarding" replace />;
  return <Outlet />;
}
