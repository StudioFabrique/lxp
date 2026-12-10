import LastParcours from "../components/last-parcours";
import FeedbacksCta from "../components/feedbacks-cta";
import LastModules from "../components/last-modules";
import Header from "../../../components/headers/Header";
import PageWrapper from "../../../components/wrappers/PageWrapper";
import { useAdminDashboard } from "../hooks/use-admin-dashboard";
import { isTeacherUser } from "../../../utils/helpers/user-role";
import GroupAiAlerts from "../components/group-ai-alerts";
import QuickActions from "../components/quick-actions";
import { useSearchParams } from "react-router";
import { cn } from "../../../utils/cn";
import AdminOnboarding from "../components/onboarding/admin-onboarding";

const AdminDashboard = () => {
  const {
    user,
    welcomeTitle,
    welcomeMessage,
    parcours,
    modules,
    modulesTotal,
    teachersCount,
    studentsCount,
    groupsCount,
    adminsCount,
    isRoot,
    isParcoursLoading,
    isModulesLoading,
  } = useAdminDashboard();
  const [searchParams, setSearchParams] = useSearchParams();
  const isTeacher = isTeacherUser(user);
  // Instance vide : la checklist de mise en route s'affiche au-dessus du bouton de création de la première formation.
  const showOnboarding = !isParcoursLoading && parcours.length === 0;

  const openCreateModal = (key: "createFormation" | "createParcours") => {
    const next = new URLSearchParams(searchParams);
    next.set(key, "true");
    setSearchParams(next);
  };

  return (
    <PageWrapper>
      <Header
        title={welcomeTitle}
        description={welcomeMessage}
        classname="capitalize"
        containerClassname="z-41 md:z-41"
        showTitleInTopBar
      >
        <QuickActions
          onCreateFormation={() => openCreateModal("createFormation")}
          onCreateParcours={() => openCreateModal("createParcours")}
        />
      </Header>

      {/* --- Contenu Principal --- */}
      <section className={cn("flex w-full flex-col", showOnboarding ? "gap-2" : "gap-4")}>
        {showOnboarding ? (
          <AdminOnboarding
            isTeacher={isTeacher}
            formations={parcours}
            modulesCount={modules.length}
            teachersCount={teachersCount}
            studentsCount={studentsCount}
            groupsCount={groupsCount}
            canAddAdmin={isRoot}
            adminsCount={adminsCount}
            onCreateFormation={() => openCreateModal("createFormation")}
            onCreateParcours={() => openCreateModal("createParcours")}
          />
        ) : null}
        {isTeacher && !showOnboarding ? (
          <div className="flex flex-col gap-4 lg:flex-row lg:items-stretch">
            <div className="flex lg:w-80 lg:shrink-0">
              <FeedbacksCta />
            </div>
            {parcours.some((formation) => formation.parcours.length > 0) ? (
              <div className="flex min-w-0 flex-1">
                <GroupAiAlerts />
              </div>
            ) : null}
          </div>
        ) : null}
        <LastParcours
          parcours={parcours}
          isLoading={isParcoursLoading}
          showQuickActions={false}
          hasOnboarding={showOnboarding}
        />
        <LastModules
          modules={modules}
          total={modulesTotal}
          isLoading={isModulesLoading}
        />
      </section>
    </PageWrapper>
  );
};

export default AdminDashboard;
