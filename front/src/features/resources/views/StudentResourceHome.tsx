import { FolderOpen } from "lucide-react";
import ResourcesListCard from "../components/list/ResourcesListCard";
import Header from "../../../components/headers/Header";
import EmptyStatePlaceholder from "../../../components/UI/empty-state-placeholder";
import MultiCriteriaSearch from "../../../components/UI/multi-criteria-search";
import TablePagination from "../../../components/table/TablePagination";
import PageWrapper from "../../../components/wrappers/PageWrapper";
import useStudentResources from "../hooks/useStudentResources";
import LoadingSkeleton from "../../../components/loaders/LoadingSkeleton";
import ErrorStatePlaceholder from "../../../components/UI/error-state-placeholder";

export default function StudentResourceHome() {
  const {
    page,
    totalPages,
    dataList,
    isLoading,
    isError,
    refetch,
    setPage,
    perPage,
    setPerPage,
    handleOnChangeValue,
    searchTerm,
  } = useStudentResources();

  return (
    <PageWrapper as="main">
      <Header
        title="Ressources supplémentaires"
        description="Accédez à plus de ressources supplémentaires"
      />

      {(dataList?.length ?? 0) > 0 || searchTerm ? (
        <MultiCriteriaSearch
          value={searchTerm}
          onChange={handleOnChangeValue}
          criteria={["titre"]}
          placeholder="Rechercher une ressource..."
        />
      ) : null}

      {isLoading ? (
        <LoadingSkeleton
          variant="cards"
          label="Chargement des ressources supplémentaires"
        />
      ) : isError ? (
        <ErrorStatePlaceholder
          title="Impossible de charger les ressources supplémentaires"
          onRetry={refetch}
        />
      ) : dataList && dataList.length > 0 ? (
        <>
          <div data-fill-page>
            <ResourcesListCard resourcesList={dataList} />
          </div>

          {totalPages && totalPages > 0 ? (
            <TablePagination
              currentPage={page}
              maxPage={totalPages}
              itemsPerPage={perPage}
              onSetCurrentPage={setPage}
              onSetItemsPerPage={(itemsPerPage) => {
                setPerPage(itemsPerPage);
                setPage(1);
              }}
              onSetPreviousPage={() =>
                setPage((current) => Math.max(current - 1, 1))
              }
              onSetNextPage={() =>
                setPage((current) => Math.min(current + 1, totalPages))
              }
            />
          ) : null}
        </>
      ) : (
        <EmptyStatePlaceholder
          icon={FolderOpen}
          title={
            searchTerm
              ? "Aucune ressource ne correspond à votre recherche"
              : "Aucune ressource disponible"
          }
          description={
            searchTerm
              ? undefined
              : "Les ressources partagées par vos formateurs apparaîtront ici."
          }
        />
      )}
    </PageWrapper>
  );
}
