import { useState } from "react";
import { useParams } from "react-router";
import { Edit, Mail, Rocket } from "lucide-react";
import Header from "../../../components/headers/Header";
import PageWrapper from "../../../components/wrappers/PageWrapper";
import BoxWrapper from "../../../components/wrappers/BoxWrapper";
import Loader from "../../../components/loaders/Loader";
import UserConnection from "../components/user-data/UserConnection";
import IndicatorsGrid from "../components/user-data/IndicatorsGrid";
import PredictionButton from "../components/user-data/PredictionButton";
import UserDataCollapse from "../components/user-data/UserDataCollapse";
import { localeDate } from "../../../utils/helpers/locale-date";
import StudentParcoursModal from "../components/user-data/StudentParcoursModal";
import StudentIdentity from "../components/user-data/StudentIdentity";
import HeaderActions from "../../../components/headers/HeaderActions";
import PredictionPanel from "../components/user-data/PredictionPanel";
import useTeacher from "../hooks/useTeacher";
import useStudentIndicators from "../hooks/useStudentIndicators";
import useStudentPrediction from "../hooks/useStudentPrediction";
import AnalysisFeedbackForm from "../components/user-data/AnalysisFeedbackForm";
import AnalysisHistory from "../components/user-data/AnalysisHistory";
import DeclaredLearningProfile from "../components/user-data/DeclaredLearningProfile";
import LinkPreview from "../../profile/components/information/LinkPreview";
import ErrorStatePlaceholder from "../../../components/UI/error-state-placeholder";

export default function UserData() {
  const { studentId } = useParams();
  const [dailyLimitReached, setDailyLimitReached] = useState(false);
  const [isParcoursModalOpen, setIsParcoursModalOpen] = useState(false);
  const { student, parcours, parcoursList, imageUrl, learningProfile, isLoading, isError } = useTeacher(
    studentId!,
  );
  const indicatorsQuery = useStudentIndicators(studentId!);
  // L'analyse porte sur la fenêtre des indicateurs affichés, pour que le
  // formateur juge sur exactement ce qu'il a sous les yeux.
  const predictionQuery = useStudentPrediction(
    studentId!,
    indicatorsQuery.range,
  );

  const hasSeveralParcours = parcoursList.length > 1;

  return (
    <PageWrapper as="main">
      <Header title="Informations de l'apprenant">
        <HeaderActions
          actions={[
            {
              label: "Modifier l'apprenant",
              icon: Edit,
              to: `/admin/user/edit/${studentId}`,
              permission: { action: "update", object: "user" },
            },
            {
              label: "Écrire à l'apprenant",
              icon: Mail,
              onSelect: () => window.location.assign(`mailto:${student?.email ?? ""}`),
              hidden: !student?.email,
            },
            hasSeveralParcours
              ? {
                  label: "Voir les parcours",
                  icon: Rocket,
                  onSelect: () => setIsParcoursModalOpen(true),
                }
              : {
                  label: "Voir le parcours",
                  icon: Rocket,
                  to: `/admin/parcours/view/${parcours?.id}`,
                  hidden: parcours?.id === undefined,
                },
          ]}
        />
      </Header>

      {/* Identité en tête de page, hors du cadre de l'historique. */}
      {isLoading ? (
        <div className="flex flex-col items-center gap-3" aria-label="Chargement de l'identité de l'apprenant">
          <div className="skeleton size-20 shrink-0 rounded-full" />
          <div className="flex flex-col items-center gap-2">
            <div className="skeleton h-7 w-56" />
            <div className="skeleton h-4 w-72 max-w-full" />
          </div>
        </div>
      ) : student ? (
        <StudentIdentity student={student} parcoursTitle={parcours?.title ?? null} imageUrl={imageUrl} />
      ) : null}

      {/* Le résultat se lit avant tout le reste : c'est ce qui décide d'un
          accompagnement, les indicateurs détaillés viennent l'étayer ensuite. */}
      {predictionQuery.prediction ? (
        <BoxWrapper>
          <PredictionPanel prediction={predictionQuery.prediction} />
          <div className="mt-4 flex justify-end">
            <AnalysisFeedbackForm key={predictionQuery.prediction.analysisId} prediction={predictionQuery.prediction} />
          </div>
        </BoxWrapper>
      ) : null}

      <BoxWrapper><AnalysisHistory
          key={studentId}
          studentId={studentId!}
          onDailyAnalysisChange={setDailyLimitReached}
          action={
            <PredictionButton
              onAnalyze={() => predictionQuery.predict()}
              isPending={predictionQuery.isPending}
              disabled={indicatorsQuery.isLoading || indicatorsQuery.isError}
              hasResult={predictionQuery.prediction !== null}
              dailyLimitReached={dailyLimitReached}
            />
          }
        /></BoxWrapper>

      {isLoading ? (
        <Loader variant="detail" label="Chargement des informations de l'apprenant" />
      ) : isError ? (
        <ErrorStatePlaceholder
          title="Impossible de charger les informations de cet apprenant"
        />
      ) : student ? (
        <>
          <UserConnection
            tokenStats={student.promptStats}
            progression={indicatorsQuery.indicators?.parcours_progression ?? null}
          />

          <DeclaredLearningProfile data={learningProfile} />
          <UserDataCollapse title="Passions et liens">
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <section><h2 className="text-lg font-bold">Mes passions</h2>{student.hobbies?.length ? <ul className="mt-2 flex flex-wrap gap-2">{student.hobbies.map((hobby) => <li key={hobby._id ?? hobby.title} className="rounded-lg border border-base-300 bg-base-200 px-3 py-1.5 text-sm">{hobby.title}</li>)}</ul> : <p className="text-sm text-base-content/60">Aucune passion renseignée.</p>}</section>
              <section><h2 className="text-lg font-bold">Mes liens</h2>{student.links?.some((link) => /^https?:\/\//i.test(link.url)) ? <ul className="mt-2 space-y-2">{student.links.filter((link) => /^https?:\/\//i.test(link.url)).map((link) => <li key={link._id ?? link.url} className="rounded-lg border border-base-300 bg-base-200 px-3 py-2"><LinkPreview link={link} /></li>)}</ul> : <p className="text-sm text-base-content/60">Aucun lien renseigné.</p>}</section>
            </div>
          </UserDataCollapse>

          <UserDataCollapse
            title="Indicateurs de suivi"
            description={indicatorsQuery.range ? `du ${localeDate(indicatorsQuery.range.from)} au ${localeDate(indicatorsQuery.range.to)}` : undefined}
          >
            <IndicatorsGrid
              indicators={indicatorsQuery.indicators}
              isLoading={indicatorsQuery.isLoading}
              isError={indicatorsQuery.isError}
            />
          </UserDataCollapse>
        </>
      ) : null}
      {isParcoursModalOpen ? (
        <StudentParcoursModal parcours={parcoursList} onClose={() => setIsParcoursModalOpen(false)} />
      ) : null}
    </PageWrapper>
  );
}
