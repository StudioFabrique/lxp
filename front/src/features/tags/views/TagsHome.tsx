import { useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import {
  RowSelectionState,
  SortingState,
  Updater,
} from "@tanstack/react-table";
import { LoaderCircle, PlusCircle, Tags, Trash2 } from "lucide-react";

import type { TagRow } from "../api/tag.api";
import { useTagActions } from "../hooks/useTagActions";
import { unusedTagsKey, useUnusedTags } from "../hooks/useUnusedTags";
import { useQueryClient } from "@tanstack/react-query";
import { getTagColumns, TAG_COLUMN_BREAKPOINTS } from "../components/tag-table-columns";

import PageHeader from "../../../components/headers/PageHeader";
import HeaderActions from "../../../components/headers/HeaderActions";
import DeleteUnusedTagsModal from "../components/DeleteUnusedTagsModal";
import PermissionGuard from "../../../components/guards/PermissionGuard";
import BoxWrapper from "../../../../src/components/wrappers/BoxWrapper";
import MultiCriteriaSearch from "../../../components/UI/multi-criteria-search";
import Modal from "../../../components/UI/modal/modal";
import TagsHomeAdding from "./TagsHomeAdding";
import TagsHomeEditing from "./TagsHomeEditing";
import useTablePaginatedData from "../../../components/table/hooks/useTablePaginatedData";
import { DataTable } from "../../../components/table/DataTable";
import TablePagination from "../../../components/table/TablePagination";
import TableActionsButtons from "../../../components/table/TableActionsButtons";
import TableActionsModal from "../../../components/table/TableActionsModal";
import { cn } from "../../../utils/cn";
import { formatNumber } from "../../../utils/helpers/format-number";
import { NO_CHANGES_REASON } from "../../../components/form/save-block-reasons";
import LoadingSkeleton from "../../../components/loaders/LoadingSkeleton";

const TagsHome = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const editId = searchParams.get("editId");
  const isModalOpen = searchParams.has("openModal");

  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const [canSubmitTags, setCanSubmitTags] = useState(false);
  const idsList = Object.keys(rowSelection);
  const [idToDelete, setIdToDelete] = useState<number | null>(null);
  const [isDeletingUnused, setIsDeletingUnused] = useState(false);

  const {
    data,
    isLoading,
    searchValue,
    totalItems,
    sortProperty,
    isAscDirection,
    onRefreshData,
    onSubmitSearchValue,
    onSortProperty,
    ...pagination
  } = useTablePaginatedData<TagRow>("/tag/paginate", {
    apiSearchEndpoint: "/tag/paginate-search",
    searchProperty: "name",
  });

  const queryClient = useQueryClient();
  const unusedTags = useUnusedTags();

  const refreshAndClearSelection = () => {
    setRowSelection({});
    onRefreshData();
    void queryClient.invalidateQueries({ queryKey: unusedTagsKey });
  };

  const {
    onDeleteSelected,
    onDeleteOne,
    onCreateTags,
    onEditTag,
    isDeleting,
    isSubmitting,
  } = useTagActions(refreshAndClearSelection);

  const closeModal = () => {
    setCanSubmitTags(false);
    navigate(".", { replace: true });
  };

  const tagToDelete = useMemo(
    () => data.find((t) => t.id === idToDelete),
    [data, idToDelete],
  );

  const sorting: SortingState = sortProperty
    ? [{ id: sortProperty, desc: !isAscDirection }]
    : [];

  const handleSortingChange = (updater: Updater<SortingState>) => {
    const newSorting =
      typeof updater === "function" ? updater(sorting) : updater;
    if (newSorting.length > 0) onSortProperty(newSorting[0].id);
  };

  const columns = useMemo(() => getTagColumns((id) => setIdToDelete(id)), []);

  const onRetreiveItemsValues = (property: keyof TagRow) =>
    data
      .filter((item) => item.id !== undefined && rowSelection[String(item.id)])
      .map((item) => String(item[property]));

  const handleConfirmSingleDelete = async () => {
    if (idToDelete !== null) {
      await onDeleteOne(idToDelete);
      setIdToDelete(null);
    }
  };

  return (
    <div>
      {isModalOpen && (
        <Modal
          title={editId ? "Modification du tag" : "Création des tags"}
          leftLabel="Annuler"
          onLeftClick={closeModal}
          rightLabel="Valider"
          onRightClick={() => {
            const btn = document.getElementById(
              "modal-submit-btn",
            ) as HTMLButtonElement | null;
            btn?.click();
          }}
          isSubmitting={isSubmitting}
          rightDisabled={!canSubmitTags}
rightDisabledReason={editId ? NO_CHANGES_REASON : "Ajoutez au moins un tag"}
        >
          {editId ? (
            <TagsHomeEditing
              onCanSubmitChange={setCanSubmitTags}
              tag={
                data.find((t) => t.id === +editId) ?? {
                  id: +editId,
                  name: "",
                  color: "",
                }
              }
              onSubmitTag={(id, name) => {
                onEditTag(id, name);
                closeModal();
              }}
            />
          ) : (
            <TagsHomeAdding
              onCanSubmitChange={setCanSubmitTags}
              onSubmitAllTags={async (tags) => {
                try {
                  await onCreateTags(
                    tags.map((t) => ({ name: t.name, color: t.color })),
                  );
                  closeModal();
                } catch {
                  // La mutation affiche l'erreur et garde la modale ouverte.
                }
              }}
            />
          )}
        </Modal>
      )}

      <PageHeader
        title="Liste des tags"
        description="Créer, modifier et supprimer des tags"
      >
        <HeaderActions
          actions={[
            {
              label: "Créer un nouveau tag",
              icon: PlusCircle,
              to: "?openModal=true",
              permission: { action: "write", object: "tag" },
            },
            {
              label: "Supprimer tous les tags inutilisés",
              icon: Trash2,
              onSelect: () => setIsDeletingUnused(true),
              permission: { action: "delete", object: "tag" },
              hidden: !unusedTags.data?.length,
              danger: true,
            },
          ]}
        />
      </PageHeader>

      {isLoading && data.length === 0 && !searchValue ? (
        <LoadingSkeleton variant="block" label="Chargement des tags" />
      ) : (
        <BoxWrapper
          className={cn((data.length > 0 || isLoading || searchValue) && "px-10", "items-center")}
          unstyled={!isLoading && data.length === 0 && !searchValue}
        >
          {isLoading || data.length > 0 || searchValue ? (
            <div className="w-full">
              <MultiCriteriaSearch
                value={searchValue ?? ""}
                onChange={onSubmitSearchValue}
                placeholder="Rechercher un tag"
                criteria={["nom", "couleur"]}
                actions={
                  <TableActionsButtons<TagRow>
                  isLoading={isLoading || isDeleting}
                  isDisabled={idsList.length === 0}
                  onRefreshData={onRefreshData}
                  actions={[
                    {
                      title: "Supprimer les tags sélectionnés",
                      description: `${formatNumber(idsList.length)} tag(s) vont être supprimé(s)`,
                      rightButtonTitle: "Supprimer",
                      onConfirm: () => onDeleteSelected(idsList),
                    },
                  ]}
                  retreiveItemsProperty="name"
                  onRetreiveItemsValuesByPropertyFromIdList={
                    onRetreiveItemsValues
                  }
                  />
                }
              />
            </div>
          ) : null}

          <div className="w-full">
            <DataTable
            loadingVariant="block"
              columns={columns}
              columnBreakpoints={TAG_COLUMN_BREAKPOINTS}
              data={data}
              isLoading={isLoading}
              isSearching={Boolean(searchValue)}
              rowSelection={rowSelection}
              setRowSelection={setRowSelection}
              sorting={sorting}
              setSorting={handleSortingChange}
              canSelectRow={(tag) => tag.canDelete}
              emptyIcon={Tags}
              emptyMessage={
                searchValue
                  ? "Aucun tag ne correspond à votre recherche"
                  : "Aucun tag disponible"
              }
              emptyDescription="Créez un tag pour classer vos parcours et retrouver vos contenus plus facilement."
              emptyAction={
                <PermissionGuard object="tag" action="write">
                  <Link className="btn btn-primary" to="?openModal=true">
                    <PlusCircle className="size-5" />
                    Créer un nouveau tag
                  </Link>
                </PermissionGuard>
              }
            />
          </div>

          {data.length > 0 ? (
            <div className="w-full mt-5">
              <TablePagination leftText={`Tags : ${formatNumber(totalItems)}`} {...pagination} />
            </div>
          ) : null}
        </BoxWrapper>
      )}

      {isDeletingUnused ? (
        <DeleteUnusedTagsModal
          onClose={() => setIsDeletingUnused(false)}
          onDeleted={refreshAndClearSelection}
        />
      ) : null}

      <TableActionsModal
        isOpen={idToDelete !== null}
        onCancel={() => setIdToDelete(null)}
        isPending={isDeleting}
        title="Confirmation de suppression"
        description="Êtes-vous sûr de vouloir supprimer ce tag ?"
        descList={tagToDelete ? [tagToDelete.name] : undefined}
      >
        <button
          className="btn btn-error btn-md"
          onClick={handleConfirmSingleDelete}
          disabled={isDeleting}
        >
          {isDeleting && <LoaderCircle className="size-5 animate-spin" />}
          Confirmer
        </button>
      </TableActionsModal>
    </div>
  );
};

export default TagsHome;
