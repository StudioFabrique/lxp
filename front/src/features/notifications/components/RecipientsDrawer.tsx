import { useQuery } from "@tanstack/react-query";
import type { ColumnDef, OnChangeFn, RowSelectionState, StockFeatures } from "@tanstack/react-table";
import { useDeferredValue, useId, useState } from "react";
import { DataTable } from "../../../components/table/DataTable";
import { personSelectionColumn } from "../../../components/table/person-selection-column";
import ErrorStatePlaceholder from "../../../components/UI/error-state-placeholder";
import { getApiErrorMessage } from "../../../utils/helpers/api-error-message";
import { formatNumber } from "../../../utils/helpers/format-number";
import { notificationApi, notificationKeys } from "../api/notification.api";
import { notificationLimits } from "../notification.schema";
import type { Recipient, RecipientAudience, RecipientOption } from "../notification.types";
import SelectionDrawer from "./SelectionDrawer";

// Même borne que `searchResults` dans `api/src/config/notification.ts`.
const SEARCH_RESULTS = 30;

const columns: ColumnDef<StockFeatures, RecipientOption>[] = [
  personSelectionColumn<RecipientOption>(),
  { accessorKey: "lastname", header: "Nom", enableSorting: false },
  { accessorKey: "firstname", header: "Prénom", enableSorting: false },
];

type Props = {
  audience: RecipientAudience;
  initialSelection: Recipient[];
  onConfirm: (recipients: Recipient[]) => void;
  onClose: () => void;
};

/** La sélection n'est reportée dans le formulaire qu'à la validation. */
const RecipientsDrawer = ({ audience, initialSelection, onConfirm, onClose }: Props) => {
  const id = useId();
  const [selected, setSelected] = useState(initialSelection);
  const [search, setSearch] = useState("");
  const term = useDeferredValue(search.trim());
  const query = useQuery({
    queryKey: notificationKeys.recipients(audience, term),
    queryFn: () => notificationApi.recipients(audience, term),
  });
  const rowSelection: RowSelectionState = Object.fromEntries(
    selected.map((recipient) => [recipient.id, true as const]),
  );
  // La sélection survit aux recherches : les personnes non affichées restent cochées.
  const setRowSelection: OnChangeFn<RowSelectionState> = (updater) => {
    const next = typeof updater === "function" ? updater(rowSelection) : updater;
    const known = new Map(
      [...(query.data ?? []), ...selected].map(({ id, name }) => [id, { id, name }]),
    );
    setSelected(
      Object.keys(next)
        .filter((key) => next[key])
        .flatMap((key) => known.get(key) ?? []),
    );
  };

  return (
    <SelectionDrawer
      title={audience === "students" ? "Choisir des étudiants" : "Choisir des formateurs"}
      disabled={selected.length === 0 || selected.length > notificationLimits.recipients}
      onConfirm={() => onConfirm(selected)}
      onClose={onClose}
    >
      <label htmlFor={id} className="sr-only">
        Rechercher par prénom ou nom
      </label>
      <input
        id={id}
        type="search"
        className="input input-bordered w-full"
        placeholder="Rechercher par prénom ou nom"
        autoComplete="off"
        maxLength={notificationLimits.search}
        value={search}
        onChange={(event) => setSearch(event.target.value)}
      />
      {query.isError ? (
        <ErrorStatePlaceholder
          compact
          title="Les destinataires n'ont pas pu être chargés"
          description={getApiErrorMessage(query.error, "Réessayez dans un instant.")}
          onRetry={() => void query.refetch()}
        />
      ) : (
        <DataTable
          columns={columns}
          data={query.data ?? []}
          rowSelection={rowSelection}
          setRowSelection={setRowSelection}
          isLoading={query.isPending}
          isSearching={Boolean(term)}
          emptyMessage={term ? "Aucun destinataire trouvé" : "Aucun compte actif accessible"}
        />
      )}
      {query.data?.length === SEARCH_RESULTS && (
        <p className="text-xs text-base-content/70">
          Seuls les premiers résultats sont affichés : précisez la recherche.
        </p>
      )}
      <p className="text-sm" role="status">
        Sélectionnés : {formatNumber(selected.length)}
      </p>
      {selected.length > notificationLimits.recipients && (
        <p className="text-xs text-error" role="alert">
          Choisissez au plus {formatNumber(notificationLimits.recipients)} destinataires.
        </p>
      )}
    </SelectionDrawer>
  );
};

export default RecipientsDrawer;
