import AuthOnboardingBrand from "../components/AuthOnboardingBrand";
import AuthOnboardingChatbot from "../components/AuthOnboardingChatbot";
import { useAuthIntro } from "../hooks/useAuthIntro";
import { useContext, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Navigate, useNavigate, useNavigation } from "react-router";
import { LayoutGroup, motion, useReducedMotion } from "motion/react";
import { LoaderCircle, ArrowRight } from "lucide-react";
import toast from "react-hot-toast";
import { AuthContext } from "../../../store/AuthProvider";
import OnboardingProgressPanel from "../../../components/UI/OnboardingProgressPanel";
import OnboardingFooter from "../../../components/UI/OnboardingFooter";
import ReleaseNotesCard from "../../../components/UI/ReleaseNotesCard";
import WelcomeActions from "../components/WelcomeActions";
import ThemeSelectionStep from "../../learning-profile/ThemeSelectionStep";
import DropoutPreferencesForm from "../../dashboard-ia/components/DropoutPreferencesForm";
import { dashboardIAApi } from "../../dashboard-ia/api/dashboardIA.api";
import { staffOnboardingApi } from "../api/staff-onboarding.api";
import AuthIntroLoading from "../components/AuthIntroLoading";
import { cn } from "../../../utils/cn";
import { useAuthExit } from "../hooks/useAuthExit";
import ErrorStatePlaceholder from "../../../components/UI/error-state-placeholder";

export default function StaffOnboarding() {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const navigation = useNavigation();
  const client = useQueryClient();
  const reduceMotion = useReducedMotion();
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [footerContainer, setFooterContainer] = useState<HTMLDivElement | null>(
    null,
  );
  const admin = user?.roles?.[0]?.rank === 1;
  const adminStatus = useQuery({
    queryKey: ["staff-onboarding"],
    queryFn: staffOnboardingApi.get,
    enabled: admin,
  });
  const teacherStatus = useQuery({
    queryKey: ["dropout-preferences"],
    queryFn: dashboardIAApi.queries.getDropoutPreferences,
    enabled: !admin,
  });
  const required = admin
    ? adminStatus.data?.required
    : teacherStatus.data?.onboardingRequired;

  const showIntro = useAuthIntro(step === 0 && required === true);
  const { canRedirect, play: playExit } = useAuthExit(required === false);

  if (admin ? adminStatus.isPending : teacherStatus.isPending)
    return <AuthIntroLoading />;
  if (admin ? adminStatus.isError : teacherStatus.isError)
    return (
      <div className="m-auto w-full">
        <ErrorStatePlaceholder
          title="Impossible de charger votre accueil"
          onRetry={() =>
            void (admin ? adminStatus.refetch() : teacherStatus.refetch())
          }
          withBorder={false}
        />
      </div>
    );
  if (saving || navigation.state !== "idle" || !required)
    return (
      <>
        <output role="status"
          className="flex min-h-64 w-full flex-1 flex-col items-center justify-center gap-4 text-center"
        >
          <LoaderCircle
            className="size-8 animate-spin text-primary"
            aria-hidden="true"
          />
          <p className="font-semibold">Préparation de votre espace…</p>
          <p className="text-sm text-base-content/70">
            Votre tableau de bord est en cours de chargement.
          </p>
        </output>
        {!required && canRedirect && <Navigate to="/admin/dashboard" replace />}
      </>
    );

  const finishAdmin = async () => {
    setSaving(true);
    try {
      await staffOnboardingApi.complete();
      client.setQueryData(["staff-onboarding"], { required: false });
      await playExit();
      navigate("/admin/dashboard", { replace: true });
    } catch {
      toast.error("Impossible d'enregistrer votre accueil.");
    } finally {
      setSaving(false);
    }
  };

  const teacherCompleted = () =>
    void playExit().then(() => navigate("/admin/dashboard", { replace: true }));
  const isWelcome = step === 0;
  return (
    <LayoutGroup>
      <div className="flex min-h-0 w-full flex-1 flex-col">
        <AuthOnboardingBrand
          intro={showIntro}
          className={cn(!showIntro && (isWelcome ? "mb-12 mt-[clamp(5rem,15vh,10rem)]" : "mb-10"))}
        />
        {!showIntro && isWelcome && (
          <motion.section
            className="flex w-full flex-1 flex-col text-center"
            initial={{ opacity: 0, y: reduceMotion ? 0 : 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.7, delay: reduceMotion ? 0 : 0.45, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="mx-auto max-w-md">
              <h1 className="text-2xl font-bold">Bienvenue sur ANDRIA</h1>
              <AuthOnboardingChatbot introduction={false} compact message={admin
                  ? "Préparez votre espace d’administration en choisissant votre thème. Vous pourrez le modifier plus tard depuis votre profil."
                  : "Personnalisez votre espace et choisissez si vous souhaitez activer l’analyse automatique du décrochage pour vos parcours."} />
            </div>
            <motion.button
              initial={reduceMotion ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
              transition={{ duration: reduceMotion ? 0 : 0.7, delay: reduceMotion ? 0 : 0.65, ease: [0.22, 1, 0.36, 1] }}
              type="button"
              className={cn("btn btn-primary mx-auto mt-9 w-full gap-2 rounded-lg", admin ? "max-w-md" : "max-w-xs")}
              onClick={() => setStep(1)}
            >
              Commencer <ArrowRight className="size-4" />
            </motion.button>
            {admin ? (
              <div className="mx-auto w-full max-w-md">
                <WelcomeActions />
              </div>
            ) : (
              <ReleaseNotesCard className="mx-auto mt-3 h-28 w-full max-w-xs flex-none" />
            )}
          </motion.section>
        )}
        {!showIntro && !isWelcome && (
          <motion.div
            className="flex min-h-0 flex-1 flex-col"
            initial={{ opacity: 0, y: reduceMotion ? 0 : 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.45 }}
          >
            <OnboardingProgressPanel
              contentKey={String(step)}
              currentStep={step}
              stepCount={admin ? 1 : 2}
              progressLabel="Progression de l’accueil"
              className="min-h-[600px] flex-none lg:min-h-0 lg:flex-1"
              footer={
                step === 1 ? (
                  <OnboardingFooter>
                    <button
                      type="button"
                      className="btn btn-ghost w-full text-base normal-case sm:w-auto"
                      onClick={() => setStep(0)}
                    >
                      Précédent
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary w-full text-base normal-case sm:w-auto"
                      disabled={saving}
                      onClick={() => (admin ? void finishAdmin() : setStep(2))}
                    >
                      {admin ? "Terminer" : "Continuer"}
                    </button>
                  </OnboardingFooter>
                ) : (
                  <div ref={setFooterContainer} />
                )
              }
            >
              {step === 1 ? (
                <ThemeSelectionStep />
              ) : (
                <div className="flex flex-1 flex-col gap-5">
                  <div>
                    <h1 className="text-2xl font-bold">
                      Suivi de vos apprenants
                    </h1>
                    <AuthOnboardingChatbot introduction={false} compact message="Repérez les groupes qui pourraient avoir besoin d’un accompagnement. Choisissez les alertes et les récapitulatifs que vous souhaitez recevoir." />
                  </div>
                  {teacherStatus.data && (
                    <DropoutPreferencesForm
                      initial={teacherStatus.data}
                      footerContainer={footerContainer}
                      onSaved={teacherCompleted}
                      onBack={() => setStep(1)}
                      submitLabel="Terminer"
                      completeOnboarding={false}
                    />
                  )}
                </div>
              )}
            </OnboardingProgressPanel>
          </motion.div>
        )}
      </div>
    </LayoutGroup>
  );
}
