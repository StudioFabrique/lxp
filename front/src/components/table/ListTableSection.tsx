import type { ComponentProps } from "react";
import type { RowData } from "@tanstack/react-table";

import { cn } from "../../utils/cn";
import LoadingSkeleton from "../loaders/LoadingSkeleton";
import MultiCriteriaSearch from "../UI/multi-criteria-search";
import BoxWrapper from "../wrappers/BoxWrapper";
import { DataTable, type DataTableProps } from "./DataTable";
import TablePagination, { type TablePaginationProps } from "./TablePagination";

type ListTableSectionProps<TData extends RowData> = Omit<
  DataTableProps<TData>,
  "loadingVariant" | "isSearching"
> & {
  /** Nomme ce qui est chargé, pour les technologies d'assistance. */
  loadingLabel: string;
  search: Omit<ComponentProps<typeof MultiCriteriaSearch>, "children">;
  pagination: TablePaginationProps;
};

/**
 * Contenu principal d'une page de liste : recherche, tableau et pagination.
 * Une liste vide, hors recherche, n'affiche que l'état vide du tableau.
 */
export default function ListTableSection<TData extends RowData>({
  loadingLabel,
  search,
  pagination,
  ...table
}: Readonly<ListTableSectionProps<TData>>) {
  const hasRows = table.data.length > 0;
  const isSearching = Boolean(search.value);

  if (table.isLoading && !hasRows && !isSearching) {
    return <LoadingSkeleton variant="block" label={loadingLabel} />;
  }

  const hasContent = table.isLoading || hasRows || isSearching;

  return (
    <BoxWrapper
      className={cn("items-center", hasContent && "px-10")}
      unstyled={!hasContent}
      data-fill-page={hasContent || undefined}
    >
      {hasContent ? (
        <div className="w-full">
          <MultiCriteriaSearch {...search} />
        </div>
      ) : null}

      <div className="w-full">
        <DataTable {...table} loadingVariant="block" isSearching={isSearching} />
      </div>

      {hasRows ? (
        <div className="mt-auto w-full pt-5 md:pointer-events-none md:sticky md:bottom-3 md:z-20">
          <TablePagination {...pagination} />
        </div>
      ) : null}
    </BoxWrapper>
  );
}
