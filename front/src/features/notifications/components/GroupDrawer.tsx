import type { ColumnDef, StockFeatures } from "@tanstack/react-table";
import { useId, useState } from "react";
import { DataTable } from "../../../components/table/DataTable";
import { formatNumber } from "../../../utils/helpers/format-number";
import { normalizeSearchText } from "../../../utils/helpers/normalize-search-text";
import { formatTitle } from "../../../utils/helpers/text-helpers";
import type { TargetGroup } from "../notification.types";
import SelectionDrawer from "./SelectionDrawer";

const buildColumns = (
  selectedId: string,
  onSelect: (groupId: string) => void,
): ColumnDef<StockFeatures, TargetGroup>[] => [
  {
    id: "select",
    header: () => <span className="sr-only">Sélection</span>,
    cell: ({ row }) => (
      <input
        type="radio"
        name="notification-group"
        className="radio radio-primary radio-sm"
        aria-label={`Choisir le groupe ${formatTitle(row.original.name)}`}
        checked={selectedId === row.original.id}
        onChange={() => onSelect(row.original.id)}
      />
    ),
    enableSorting: false,
  },
  {
    accessorKey: "name",
    header: "Groupe",
    cell: ({ row }) => formatTitle(row.original.name),
    enableSorting: false,
  },
  {
    accessorKey: "parcoursTitle",
    header: "Parcours",
    cell: ({ row }) =>
      row.original.parcoursTitle ? formatTitle(row.original.parcoursTitle) : "Aucun parcours",
    enableSorting: false,
  },
  {
    accessorKey: "studentCount",
    header: "Apprenants",
    cell: ({ row }) => formatNumber(row.original.studentCount),
    enableSorting: false,
  },
];

type Props = {
  groups: TargetGroup[];
  initialGroupId: string;
  onConfirm: (groupId: string) => void;
  onClose: () => void;
};

const GroupDrawer = ({ groups, initialGroupId, onConfirm, onClose }: Props) => {
  const id = useId();
  const [selectedId, setSelectedId] = useState(initialGroupId);
  const [search, setSearch] = useState("");
  const term = normalizeSearchText(search.trim());
  const visible = groups.filter((group) =>
    [group.name, group.parcoursTitle ?? ""].some((value) =>
      normalizeSearchText(value).includes(term),
    ),
  );

  return (
    <SelectionDrawer
      title="Choisir un groupe"
      disabled={!selectedId}
      onConfirm={() => onConfirm(selectedId)}
      onClose={onClose}
    >
      {groups.length > 0 && (
        <>
          <label htmlFor={id} className="sr-only">
            Rechercher un groupe ou un parcours
          </label>
          <input
            id={id}
            type="search"
            className="input input-bordered w-full"
            placeholder="Rechercher un groupe ou un parcours"
            autoComplete="off"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </>
      )}
      <DataTable
        columns={buildColumns(selectedId, setSelectedId)}
        data={visible}
        isSearching={Boolean(term)}
        emptyMessage={
          groups.length === 0
            ? "Aucun groupe avec des apprenants actifs"
            : "Aucun groupe trouvé"
        }
      />
    </SelectionDrawer>
  );
};

export default GroupDrawer;
