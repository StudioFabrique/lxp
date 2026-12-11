import { useMemo, useState } from "react";
import type { SortingState } from "@tanstack/react-table";
import { ArrowLeft, History } from "lucide-react";
import { useParams } from "react-router";
import { DataTable } from "../../../components/table/DataTable";
import TablePagination from "../../../components/table/TablePagination";
import Header from "../../../components/headers/Header";
import HeaderActions from "../../../components/headers/HeaderActions";
import BoxWrapper from "../../../components/wrappers/BoxWrapper";
import PageWrapper from "../../../components/wrappers/PageWrapper";
import ErrorStatePlaceholder from "../../../components/UI/error-state-placeholder";
import { formatNumber } from "../../../utils/helpers/format-number";
import { toTitleCase } from "../../../utils/helpers/text-helpers";
import { getApiErrorMessage } from "../../../utils/helpers/api-error-message";
import { AnalysisDetailsModal } from "../components/user-data/AnalysisDetailsModal";
import {
  ANALYSIS_COLUMN_BREAKPOINTS,
  getAnalysisColumns,
  getAnalysisRowClassName,
  type AnalysisRow,
} from "../components/user-data/analysis-table-columns";
import { sortAnalyses } from "../helpers/sort-analyses";
import useStudentAnalyses from "../hooks/useStudentAnalyses";
import useTeacher from "../hooks/useTeacher";
import AnalysisRiskFilter from "../components/user-data/AnalysisRiskFilter";
import { riskLevel } from "../helpers/format-prediction";
import LoadingSkeleton from "../../../components/loaders/LoadingSkeleton";

export default function StudentAnalyses() {
  const { studentId } = useParams();
  const { student } = useTeacher(studentId!);
  const analyses = useStudentAnalyses(studentId!);
  const [sorting, setSorting] = useState<SortingState>([
    { id: "evaluatedAt", desc: true },
  ]);
  const [page, setPage] = useState(1);
  const [level, setLevel] = useState<number | null>(null);
  const [perPage, setPerPage] = useState(10);
  const [selected, setSelected] = useState<AnalysisRow | null>(null);
  const columns = useMemo(() => getAnalysisColumns(), []);

  const allRows = useMemo(
    () =>
      sortAnalyses(
        (analyses.data?.items ?? []).map((item) => ({
          ...item,
          _id: item.analysisId,
        })),
        sorting[0],
      ),
    [analyses.data, sorting],
  );
  // Les niveaux au-delà du dernier connu se rangent avec les plus graves.
  const levelOf = (row: AnalysisRow) => Math.min(riskLevel(row), 3);
  const counts = [0, 1, 2, 3].map(
    (value) => allRows.filter((row) => levelOf(row) === value).length,
  );
  const rows =
    level === null ? allRows : allRows.filter((row) => levelOf(row) === level);
  const maxPage = Math.max(1, Math.ceil(rows.length / perPage));
  const currentPage = Math.min(page, maxPage);
  const studentName = student
    ? toTitleCase(`${student.firstname} ${student.lastname}`)
    : "";

  return (
    <PageWrapper as="main">
      <Header
        title={studentName ? `Analyses IA de ${studentName}` : "Analyses IA"}
        description="Historique des estimations du risque de décrochage"
      >
        <HeaderActions
          actions={[
            {
              label: "Retour à la fiche",
              icon: ArrowLeft,
              to: `/admin/user/data/${studentId}`,
            },
          ]}
        />
      </Header>
      {analyses.isError ? (
        <ErrorStatePlaceholder
          title="Impossible de charger les analyses"
          description={getApiErrorMessage(
            analyses.error,
            "Réessayez dans un instant.",
          )}
          onRetry={() => void analyses.refetch()}
        />
      ) : (
        <>
          {allRows.length > 0 ? (
            <AnalysisRiskFilter
              counts={counts}
              selected={level}
              onSelect={(value) => {
                setLevel(value);
                setPage(1);
              }}
            />
          ) : null}
          {analyses.isPending ? (
            <LoadingSkeleton variant="block" label="Chargement des analyses" />
          ) : (
            <BoxWrapper
              className="items-center px-10"
              unstyled={!analyses.isPending && rows.length === 0}
            >
              <div className="w-full">
                <DataTable
                loadingVariant="block"
                  columns={columns}
                  columnBreakpoints={ANALYSIS_COLUMN_BREAKPOINTS}
                  data={rows.slice(
                    (currentPage - 1) * perPage,
                    currentPage * perPage,
                  )}
                  isLoading={analyses.isPending}
                  sorting={sorting}
                  setSorting={setSorting}
                  onRowClick={setSelected}
                  rowClassName={getAnalysisRowClassName}
                  emptyIcon={History}
                  emptyMessage={
                    level === null
                      ? "Aucune analyse enregistrée"
                      : "Aucune analyse pour ce niveau de risque"
                  }
                  emptyDescription={
                    level === null
                      ? "Lancez une première analyse depuis la fiche de l'apprenant."
                      : undefined
                  }
                />
              </div>
              {rows.length > 0 ? (
                <div className="w-full mt-5">
                  <TablePagination
                    leftText={`Analyses : ${formatNumber(rows.length)}`}
                    currentPage={currentPage}
                    maxPage={maxPage}
                    itemsPerPage={perPage}
                    onSetCurrentPage={setPage}
                    onSetItemsPerPage={(value) => {
                      setPerPage(value);
                      setPage(1);
                    }}
                    onSetPreviousPage={() =>
                      setPage(Math.max(1, currentPage - 1))
                    }
                    onSetNextPage={() =>
                      setPage(Math.min(maxPage, currentPage + 1))
                    }
                  />
                </div>
              ) : null}
            </BoxWrapper>
          )}
        </>
      )}
      {selected ? (
        <AnalysisDetailsModal
          analysis={selected}
          onClose={() => setSelected(null)}
        />
      ) : null}
    </PageWrapper>
  );
}
