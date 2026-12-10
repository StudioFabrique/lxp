import type { ColumnDef, StockFeatures } from "@tanstack/react-table";

import type { ColumnBreakpoint } from "../../../components/table/DataTable";
import FeelingLevel from "../../../components/UI/feeling-level";
import { localeDate, localeTime } from "../../../utils/helpers/locale-date";
import type StudentFeedback from "../../../utils/interfaces/student-feedback";

export const FEEDBACK_COLUMN_BREAKPOINTS: Record<string, ColumnBreakpoint> = {
  reviewMessage: "5xl",
  teacher: "4xl",
};

export const feedbackColumns: ColumnDef<StockFeatures, StudentFeedback>[] = [
  {
    accessorKey: "name",
    header: "Nom",
    cell: ({ row }) => (
      <span className="font-semibold capitalize">{row.original.name}</span>
    ),
  },
  {
    accessorKey: "comment",
    header: "Commentaire",
    cell: ({ row }) => (
      <span className="line-clamp-2" title={row.original.comment}>
        {row.original.comment || "-"}
      </span>
    ),
  },
  {
    accessorKey: "reviewMessage",
    header: "Note de review",
    cell: ({ row }) => (
      <span className="line-clamp-2" title={row.original.reviewMessage}>
        {row.original.reviewMessage || "-"}
      </span>
    ),
  },
  {
    accessorKey: "feelingLevel",
    header: "Humeur",
    cell: ({ row }) => (
      <FeelingLevel value={row.original.feelingLevel} size={6} />
    ),
  },
  {
    accessorKey: "feedbackAt",
    header: "Date",
    cell: ({ row }) => (
      <span className="whitespace-nowrap">
        {localeDate(row.original.feedbackAt)} à{" "}
        {localeTime(row.original.feedbackAt)}
      </span>
    ),
  },
  {
    accessorKey: "teacher",
    header: "Vu par",
    cell: ({ row }) => (
      <span className="capitalize">{row.original.teacher || "-"}</span>
    ),
  },
];
