import { useState } from "react";
import type { SortingState } from "@tanstack/react-table";
import { MessageSquare } from "lucide-react";

import { DataTable } from "../../../components/table/DataTable";
import TablePagination from "../../../components/table/TablePagination";
import LoadingSkeleton from "../../../components/loaders/LoadingSkeleton";
import BoxWrapper from "../../../components/wrappers/BoxWrapper";
import { formatNumber } from "../../../utils/helpers/format-number";
import type StudentFeedback from "../../../utils/interfaces/student-feedback";
import { sortFeedbacks } from "../helpers/sort-feedbacks";
import {
  FEEDBACK_COLUMN_BREAKPOINTS,
  feedbackColumns,
} from "./feedback-table-columns";

type Props = {
  feedbacks: StudentFeedback[];
  isLoading?: boolean;
};

/** Feedbacks traités, dans le même tableau paginé que les autres listes. */
const FeedbacksList = ({ feedbacks, isLoading = false }: Props) => {
  const [sorting, setSorting] = useState<SortingState>([
    { id: "feedbackAt", desc: true },
  ]);
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const sorted = sortFeedbacks(feedbacks, sorting[0]);
  const maxPage = Math.max(1, Math.ceil(sorted.length / perPage));
  const currentPage = Math.min(page, maxPage);

  if (isLoading && sorted.length === 0) {
    return <LoadingSkeleton variant="block" label="Chargement des feedbacks" />;
  }

  return (
    <BoxWrapper
      className="items-center px-10"
      unstyled={!isLoading && sorted.length === 0}
      data-fill-page={isLoading || sorted.length > 0 || undefined}
    >
      <div className="w-full">
        <DataTable
          loadingVariant="block"
          columns={feedbackColumns}
          columnBreakpoints={FEEDBACK_COLUMN_BREAKPOINTS}
          data={sorted.slice(
            (currentPage - 1) * perPage,
            currentPage * perPage,
          )}
          isLoading={isLoading}
          sorting={sorting}
          setSorting={setSorting}
          emptyIcon={MessageSquare}
          emptyMessage="Aucun feedback traité pour le moment"
        />
      </div>
      {sorted.length > 0 ? (
        <div className="mt-auto w-full pt-5 md:pointer-events-none md:sticky md:bottom-3 md:z-20">
          <TablePagination
            leftText={`Feedbacks : ${formatNumber(sorted.length)}`}
            currentPage={currentPage}
            maxPage={maxPage}
            itemsPerPage={perPage}
            onSetCurrentPage={setPage}
            onSetItemsPerPage={(value) => {
              setPerPage(value);
              setPage(1);
            }}
            onSetPreviousPage={() => setPage(Math.max(1, currentPage - 1))}
            onSetNextPage={() => setPage(Math.min(maxPage, currentPage + 1))}
          />
        </div>
      ) : null}
    </BoxWrapper>
  );
};

export default FeedbacksList;
