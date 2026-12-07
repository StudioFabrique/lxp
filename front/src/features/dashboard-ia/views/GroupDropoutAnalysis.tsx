import { isAxiosError } from "axios";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CalendarDays,
  ChartNoAxesCombined,
  CheckCheck,
  TriangleAlert,
  Users,
} from "lucide-react";
import { Link, useLocation, useParams } from "react-router";
import Header from "../../../components/headers/Header";
import LoadingSkeleton from "../../../components/loaders/LoadingSkeleton";
import EmptyStatePlaceholder from "../../../components/UI/empty-state-placeholder";
import BoxWrapper from "../../../components/wrappers/BoxWrapper";
import PageWrapper from "../../../components/wrappers/PageWrapper";
import { dashboardIAApi } from "../api/dashboardIA.api";
import { groupAnalysisNameLines } from "../helpers/group-analysis-name";
import StudentAnalysisCard from "../components/StudentAnalysisCard";
import ErrorStatePlaceholder from "../../../components/UI/error-state-placeholder";

export default function GroupDropoutAnalysis() {
  const { groupId } = useParams();
  const location = useLocation();
  const groupName = (location.state as { groupName?: string } | null)
    ?.groupName;
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ["dropout-group", groupId],
    queryFn: () => dashboardIAApi.queries.getGroupDropoutAnalysis(groupId!),
    enabled: Boolean(groupId),
  });
  const summary = query.data;
  const nameLines = groupAnalysisNameLines(
    summary?.name ?? groupName ?? "Analyse du décrochage",
  );
  const review = useMutation({
    mutationFn: () =>
      dashboardIAApi.reviewGroupDropoutAlert(groupId!, summary!.weekKey),
    onSuccess: async () => {
      queryClient.setQueryData(
        ["dropout-group", groupId],
        (current: typeof summary) => current && { ...current, reviewed: true },
      );
      await queryClient.invalidateQueries({ queryKey: ["dropout-summaries"] });
    },
  });
  const saveAlerts = useMutation({
    mutationFn: (disabledStudentIds: string[]) =>
      dashboardIAApi.updateGroupDropoutAlertSettings(
        groupId!,
        disabledStudentIds,
      ),
    onSuccess: async ({ disabledStudentIds: saved }) => {
      queryClient.setQueryData(
        ["dropout-group", groupId],
        (current: typeof summary) =>
          current && {
            ...current,
            disabledStudentIds: saved,
          },
      );
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["dropout-summaries"] }),
        queryClient.invalidateQueries({ queryKey: ["dropout-group", groupId] }),
      ]);
    },
  });
  // La liste complète est envoyée : un seul enregistrement à la fois évite
  // qu'un second clic écrase le premier.
  const toggleStudent = (studentId: string) => {
    const ids = summary?.disabledStudentIds ?? [];
    saveAlerts.mutate(
      ids.includes(studentId)
        ? ids.filter((id) => id !== studentId)
        : [...ids, studentId],
    );
  };
  return (
    <PageWrapper as="main">
      <Header
        icon={ChartNoAxesCombined}
        title={nameLines[0]}
        description={nameLines.slice(1).join(" / ")}
      >
        <Link to="/admin/group" className="btn btn-outline md:w-32 normal-case">
          Retour
        </Link>
        {summary?.canReview &&
          summary.alertCritical > 0 &&
          (summary.reviewed ? (
            <span className="inline-flex items-center gap-2 text-sm text-success">
              <CheckCheck className="size-4" aria-hidden="true" /> Alerte prise
              en compte
            </span>
          ) : (
            <button
              type="button"
              className="btn btn-primary normal-case"
              disabled={review.isPending}
              onClick={() => review.mutate()}
            >
              <CheckCheck className="size-4" aria-hidden="true" /> Prendre en
              compte l’alerte
            </button>
          ))}
      </Header>
      {review.isError && (
        <p role="alert" className="w-full text-sm text-error">
          Impossible de prendre en compte cette alerte.
        </p>
      )}
      {saveAlerts.isError && (
        <p role="alert" className="w-full text-sm text-error">
          Impossible d’enregistrer les alertes des apprenants.
        </p>
      )}
      <section
        className="flex w-full flex-col gap-8"
        aria-label="Analyse IA du groupe"
      >
        {query.isPending ? (
          <LoadingSkeleton variant="detail" label="Chargement de l’analyse" />
        ) : query.isError &&
          isAxiosError(query.error) &&
          query.error.response?.status === 404 ? (
          <EmptyStatePlaceholder title="Aucune analyse IA disponible pour ce groupe." />
        ) : query.isError ? (
          <ErrorStatePlaceholder
            title="Impossible de charger l’analyse de ce groupe"
            onRetry={() => void query.refetch()}
          />
        ) : summary ? (
          <>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <BoxWrapper className="h-auto">
                <div className="flex items-center gap-2">
                  <Users className="size-6 text-primary" aria-hidden="true" />
                  <p className="text-sm">Apprenants analysés</p>
                </div>
                <strong className="text-3xl">{summary.analyzed}</strong>
              </BoxWrapper>
              <BoxWrapper className="h-auto">
                <div className="flex items-center gap-2">
                  <TriangleAlert
                    className="size-6 text-error"
                    aria-hidden="true"
                  />
                  <p className="text-sm">Cas critiques</p>
                </div>
                <strong className="text-3xl">{summary.critical}</strong>
              </BoxWrapper>
              <BoxWrapper className="h-auto">
                <div className="flex items-center gap-2">
                  <CalendarDays
                    className="size-6 text-primary"
                    aria-hidden="true"
                  />
                  <p className="text-sm">Date de la dernière analyse</p>
                </div>
                <strong className="text-xl">
                  {new Date(summary.completedAt).toLocaleString("fr-FR")}
                </strong>
              </BoxWrapper>
            </div>
            <div className="flex flex-col gap-4">
              <h2 className="text-xl font-semibold">Apprenants concernés</h2>
              {summary.students.length ? (
                <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2 xl:grid-cols-3">
                  {summary.students.map((student) => (
                    <StudentAnalysisCard
                      key={student.userId}
                      student={student}
                      canManage={summary.canManageAlerts}
                      disabled={summary.disabledStudentIds.includes(
                        student.userId,
                      )}
                      pending={saveAlerts.isPending}
                      onToggle={() => toggleStudent(student.userId)}
                    />
                  ))}
                </div>
              ) : (
                <EmptyStatePlaceholder title="Aucun détail individuel disponible pour ce traitement." />
              )}
            </div>
          </>
        ) : (
          <EmptyStatePlaceholder title="Aucune analyse IA disponible pour ce groupe." />
        )}
      </section>
    </PageWrapper>
  );
}
