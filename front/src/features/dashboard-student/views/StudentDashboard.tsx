import Header from "../../../components/headers/Header";
import PageWrapper from "../../../components/wrappers/PageWrapper";
import ResumeActivity from "../components/resume-activity";
import ResumeActivities from "../components/resume-activities";
import ResumeParcours from "../components/resume-parcours";
import StudentTimeline from "../components/timeline/student-timeline";
import FeelingFeedback from "../components/right-side/feeling-feedback";
import StudentAccomplishments from "../components/right-side/feedback-apprenant/student-accomplishments";
import MostReadCourses from "../components/right-side/most-read-courses";
import { useStudentDashboard } from "../hooks/use-student-dashboard";
import EmptyStatePlaceholder from "../../../components/UI/empty-state-placeholder";
import { useDemoMode } from "../../../store/DemoContext";
import { Link } from "react-router";
import { ChartNoAxesCombined, Play } from "lucide-react";
import ErrorStatePlaceholder from "../../../components/UI/error-state-placeholder";
import { usePendingFollowUp } from "../../follow-up-form/usePendingFollowUp";
import FollowUpHero from "../components/follow-up-hero";

const StudentDashboard = () => {
  const { demoMode } = useDemoMode();
  const {
    welcomeTitle,
    welcomeMessage,
    lastLesson,
    remainingLessons,
    hasLastLessons,
    isLoadingLastLessons,
    learningContext,
  } = useStudentDashboard();

  const followUp = usePendingFollowUp(!demoMode);

  const canResumeOnboarding =
    !demoMode && !learningContext.isError &&
    learningContext.data?.hasAvailableContent === true &&
    learningContext.data.onboardingRequired &&
    !learningContext.data.shouldAutoRedirect;

  // Tant qu'on ignore quoi reprendre, ne pas montrer une carte qui serait aussitôt remplacée.
  const isLoadingResume = isLoadingLastLessons || followUp.isLoading;

  if (learningContext.isLoading) {
    return (
      <PageWrapper aria-busy="true">
        <div className="skeleton h-24 w-full rounded-xl" />
        <div className="skeleton h-[50vh] w-full rounded-xl" />
      </PageWrapper>
    );
  }

  return (
    <PageWrapper>
      <Header
        title={welcomeTitle}
        description={welcomeMessage}
        classname="capitalize"
        showTitleInTopBar
      >
        {canResumeOnboarding ? (
          <Link to="/student/onboarding" className="btn btn-primary">
            <Play className="size-4 fill-current" aria-hidden="true" />
            Reprendre mon onboarding
          </Link>
        ) : (
          <Link to="/student/mon-avancement" className="btn btn-outline btn-primary">
            <ChartNoAxesCombined className="size-4" aria-hidden="true" />
            Mon avancement
          </Link>
        )}
      </Header>

      {learningContext.isError ? (
        <ErrorStatePlaceholder
          title="Impossible de charger votre contexte pédagogique"
          onRetry={() => void learningContext.refetch()}
        />
      ) : null}

      {!learningContext.isError &&
      learningContext.data?.hasAvailableContent === false ? (
        <EmptyStatePlaceholder title="Aucun contenu disponible pour l’instant, revenez plus tard !" />
      ) : null}

      {!learningContext.isError &&
      learningContext.data?.hasAvailableContent &&
      (demoMode || !learningContext.data.shouldAutoRedirect) ? (
      <div className="grid grid-cols-1 gap-8 md:gap-16 xl:grid-cols-3">
        <div
          className="flex flex-col gap-5 xl:col-span-2"
        >
          {/* <Notifications /> */}
          {followUp.isError ? (
            <ErrorStatePlaceholder
              compact
              title="Vos formulaires de suivi n'ont pas pu être chargés"
              onRetry={followUp.retry}
            />
          ) : null}
          {isLoadingResume ? (
            <div role="status" aria-label="Chargement de votre reprise">
              <div className="skeleton h-80 w-full rounded-xl" aria-hidden="true" />
            </div>
          ) : (
            <>
              {/* Un formulaire de suivi à remplir prend la place de la reprise. */}
              {followUp.form ? <FollowUpHero form={followUp.form} /> : null}
              {hasLastLessons && lastLesson ? (
                <>
                  {followUp.form ? null : <ResumeActivity lastLesson={lastLesson} />}
                  <ResumeActivities lastLessons={remainingLessons} />
                </>
              ) : followUp.form ? null : (
                <ResumeParcours />
              )}
            </>
          )}
          <StudentTimeline />
        </div>
        <div className="flex flex-col gap-5">
          {/*<UserTopBar />*/}
          <FeelingFeedback />
          <StudentAccomplishments />
          <MostReadCourses />
          {/* <Chat /> */}
        </div>
      </div>
      ) : null}
    </PageWrapper>
  );
};

export default StudentDashboard;
