import { useContext, useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { ClipboardList, GraduationCap, PlusCircle, Rocket } from "lucide-react";

import Header from "../../../../components/headers/Header";
import { followUpFormListPath } from "../../../follow-up-form/follow-up-form.paths";
import HeaderActions from "../../../../components/headers/HeaderActions";
import PageWrapper from "../../../../components/wrappers/PageWrapper";
import PermissionGuard from "../../../../components/guards/PermissionGuard";
import TablePagination from "../../../../components/table/TablePagination";
import EmptyStatePlaceholder from "../../../../components/UI/empty-state-placeholder";
import FormationModal from "../../../formation/components/FormationModal";
import LastParcoursItem from "../../../dashboard-admin/components/last-parcours-item";
import type ParcoursSummary from "../../../dashboard-admin/interfaces/parcours-summary";
import type { FormationParcoursSummary } from "../../../dashboard-admin/interfaces/parcours-summary";
import { hasRoleRank } from "../../../../utils/helpers/user-role";
import { AuthContext } from "../../../../store/AuthProvider";
import useEagerLoadingList from "../../../../hooks/useEagerLoadingList";
import MultiCriteriaSearch from "../../../../components/UI/multi-criteria-search";
import { normalizeSearchText } from "../../../../utils/helpers/normalize-search-text";
import ParcoursCreationModal from "../create/ParcoursCreationModal";
import DeleteParcoursModal from "../delete/DeleteParcoursModal";
import ParcoursExportWarningModal from "../export/ParcoursExportWarningModal";
import { useExportParcours } from "../../hooks/useExportParcours";
import { cn } from "../../../../utils/cn";
import { formatNumber } from "../../../../utils/helpers/format-number";

type AdminParcoursManagementProps = {
  formations: FormationParcoursSummary[];
  layout: "admin" | "student";
};

const AdminParcoursManagement = ({
  formations,
  layout,
}: AdminParcoursManagementProps) => {
  const isAdmin = layout === "admin";
  const { user } = useContext(AuthContext);
  const isTeacher = hasRoleRank(user, [2]);
  const usesFullWidthLayout = !isAdmin || (isTeacher && formations.length <= 1);
  const [searchParams, setSearchParams] = useSearchParams();
  const [parcoursFormationId, setParcoursFormationId] = useState<number | null>(
    null,
  );
  const isParcoursModalOpen =
    isAdmin &&
    (parcoursFormationId !== null ||
      searchParams.get("createParcours") === "true");
  const requestedFormationId = Number(searchParams.get("formationId"));
  const initialFormationId =
    parcoursFormationId && parcoursFormationId > 0
      ? parcoursFormationId
      : Number.isInteger(requestedFormationId) && requestedFormationId > 0
        ? requestedFormationId
        : undefined;
  const [parcoursToDelete, setParcoursToDelete] =
    useState<ParcoursSummary | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const normalizedSearchQuery = normalizeSearchText(searchQuery);
  const filteredFormations = useMemo(() => {
    if (!normalizedSearchQuery) return formations;

    return formations.flatMap((formation) => {
      const matchingParcours = formation.parcours.filter((parcours) =>
        [parcours.title, formation.title, formation.level].some((value) =>
          normalizeSearchText(value).includes(normalizedSearchQuery),
        ),
      );

      return matchingParcours.length > 0
        ? [{ ...formation, parcours: matchingParcours }]
        : [];
    });
  }, [formations, normalizedSearchQuery]);
  const totalParcours = useMemo(
    () =>
      filteredFormations.reduce(
        (total, formation) => total + formation.parcours.length,
        0,
      ),
    [filteredFormations],
  );
  const hasParcours = formations.some(
    (formation) => formation.parcours.length > 0,
  );
  const {
    list: paginatedFormations,
    limit,
    page,
    totalPages,
    setLimit,
    setPage,
  } = useEagerLoadingList(
    filteredFormations,
    "title",
    10,
    "id",
    `sidebar-parcours-${layout}`,
  );
  const [formationModal, setFormationModal] = useState<{
    isOpen: boolean;
    formationId: number | null;
  }>({
    isOpen: searchParams.get("createFormation") === "true",
    formationId: null,
  });

  const parcoursExport = useExportParcours();
  const [parcoursTemplate, setParcoursTemplate] = useState<{
    formationId: number;
    parcoursId: number;
  } | null>(null);

  const openFormationCreation = () => {
    setFormationModal({ isOpen: true, formationId: null });
  };

  const openFormationEdition = (formationId: number) => {
    setFormationModal({ isOpen: true, formationId });
  };

  const closeFormationModal = () => {
    setFormationModal({ isOpen: false, formationId: null });
    if (searchParams.has("createFormation")) {
      const nextSearchParams = new URLSearchParams(searchParams);
      nextSearchParams.delete("createFormation");
      setSearchParams(nextSearchParams, { replace: true });
    }
  };

  const closeParcoursModal = () => {
    setParcoursFormationId(null);
    if (searchParams.has("createParcours")) {
      const nextSearchParams = new URLSearchParams(searchParams);
      nextSearchParams.delete("createParcours");
      nextSearchParams.delete("formationId");
      setSearchParams(nextSearchParams, { replace: true });
    }
  };

  return (
    <PageWrapper as="main">
      <Header
        title={isAdmin ? "Gestion des formations" : "Liste des parcours"}
        icon={isAdmin ? GraduationCap : undefined}
        description={
          isAdmin
            ? "Gérez les formations et les parcours qui leur sont associés"
            : "Retrouvez les parcours qui vous sont attribués, regroupés par formation"
        }
      >
        {isAdmin ? (
          <HeaderActions
            actions={[
              {
                label: "Créer une formation",
                icon: GraduationCap,
                onSelect: openFormationCreation,
                permission: { action: "write", object: "formation" },
              },
              {
                label: "Créer un parcours",
                icon: Rocket,
                onSelect: () => setParcoursFormationId(-1),
                permission: { action: "write", object: "parcours" },
              },
              {
                label: "Gérer les formulaires de suivi",
                icon: ClipboardList,
                to: followUpFormListPath,
                hidden: !hasRoleRank(user, [0, 1]),
              },
            ]}
          />
        ) : null}
      </Header>

      {hasParcours ? (
        <MultiCriteriaSearch
          value={searchQuery}
          onChange={(value) => {
            setSearchQuery(value);
            setPage(1);
          }}
          criteria={["titre du parcours", "formation", "niveau"]}
          placeholder="Rechercher un parcours ou une formation..."
        />
      ) : null}

      <div data-fill-page>
        <section
          className={cn(
            "grid items-start gap-5",
            usesFullWidthLayout
              ? "grid-cols-1"
              : "grid-cols-1 lg:grid-cols-2 xl:grid-cols-3",
          )}
        >
          {paginatedFormations?.length === 0 ? (
            <div className="col-span-full">
              <EmptyStatePlaceholder
                icon={Rocket}
                title={
                  searchQuery
                    ? "Aucun parcours ne correspond à votre recherche"
                    : "Aucun parcours disponible"
                }
                description={
                  searchQuery
                    ? undefined
                    : isAdmin
                      ? "Créez une formation, puis ajoutez-y vos parcours."
                      : "Les parcours qui vous sont attribués apparaîtront ici dès leur publication."
                }
              >
                {searchQuery || !isAdmin ? null : (
                  <PermissionGuard action="write" object="formation">
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={openFormationCreation}
                    >
                      <PlusCircle className="size-5" />
                      Créer une formation
                    </button>
                  </PermissionGuard>
                )}
              </EmptyStatePlaceholder>
            </div>
          ) : null}
          {(paginatedFormations as FormationParcoursSummary[] | null)?.map(
            (formation) => (
              <LastParcoursItem
                key={formation.id}
                formation={formation}
                isManagementView
                baseRoute={layout}
                fullWidth={usesFullWidthLayout}
                onCreateParcours={isAdmin ? setParcoursFormationId : undefined}
                onEditFormation={isAdmin ? openFormationEdition : undefined}
                onDeleteParcours={isAdmin ? setParcoursToDelete : undefined}
                onExportParcours={isAdmin ? parcoursExport.request : undefined}
                onUseParcoursAsTemplate={
                  isAdmin
                    ? (parcours) =>
                        setParcoursTemplate({
                          formationId: formation.id,
                          parcoursId: parcours.id,
                        })
                    : undefined
                }
              />
            ),
          )}
          {isAdmin && formations.length > 0 ? (
            <PermissionGuard action="write" object="parcours" demoLock={false}>
              <LastParcoursItem onCreateFormation={openFormationCreation} />
            </PermissionGuard>
          ) : null}
        </section>
      </div>

      {paginatedFormations && paginatedFormations.length > 0 ? (
        <TablePagination
          currentPage={page}
          maxPage={totalPages}
          itemsPerPage={limit}
          leftText={`Parcours : ${formatNumber(totalParcours)}`}
          onSetCurrentPage={setPage}
          onSetItemsPerPage={(itemsPerPage) => {
            setLimit(itemsPerPage);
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

      {isAdmin &&
      (formationModal.isOpen ||
        searchParams.get("createFormation") === "true") ? (
        <FormationModal
          formationId={formationModal.formationId}
          onClose={closeFormationModal}
        />
      ) : null}

      {isParcoursModalOpen ? (
        <ParcoursCreationModal
          initialFormationId={initialFormationId}
          onClose={closeParcoursModal}
        />
      ) : null}

      {parcoursTemplate ? (
        <ParcoursCreationModal
          template={parcoursTemplate}
          onClose={() => setParcoursTemplate(null)}
        />
      ) : null}

      {parcoursExport.parcoursToExport ? (
        <ParcoursExportWarningModal
          parcoursTitle={parcoursExport.parcoursToExport.title}
          isExporting={parcoursExport.isExporting}
          onCancel={parcoursExport.cancel}
          onConfirm={parcoursExport.confirm}
        />
      ) : null}

      {isAdmin && parcoursToDelete ? (
        <DeleteParcoursModal
          parcours={parcoursToDelete}
          onClose={() => setParcoursToDelete(null)}
        />
      ) : null}
    </PageWrapper>
  );
};

export default AdminParcoursManagement;
