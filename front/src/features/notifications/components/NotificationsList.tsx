import { useQuery } from "@tanstack/react-query";
import { BellRing, ClipboardList, PlusCircle } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import PermissionGuard from "../../../components/guards/PermissionGuard";
import LoadingSkeleton from "../../../components/loaders/LoadingSkeleton";
import TablePagination from "../../../components/table/TablePagination";
import EmptyStatePlaceholder from "../../../components/UI/empty-state-placeholder";
import ErrorStatePlaceholder from "../../../components/UI/error-state-placeholder";
import MultiCriteriaSearch from "../../../components/UI/multi-criteria-search";
import { getApiErrorMessage } from "../../../utils/helpers/api-error-message";
import { formatNumber } from "../../../utils/helpers/format-number";
import { normalizeSearchText } from "../../../utils/helpers/normalize-search-text";
import {
  followUpFormApi,
  followUpFormKeys,
} from "../../follow-up-form/api/follow-up-form.api";
import DeleteFollowUpFormModal from "../../follow-up-form/components/DeleteFollowUpFormModal";
import FollowUpFormCard from "../../follow-up-form/components/FollowUpFormCard";
import { newFollowUpFormPath } from "../../follow-up-form/follow-up-form.paths";
import type { FollowUpForm } from "../../follow-up-form/follow-up-form.types";
import { PERIODIC_FILTER } from "../notification-filters";

const NotificationsList = ({ filter }: { filter: string }) => {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [formToDelete, setFormToDelete] = useState<FollowUpForm | null>(null);
  const query = useQuery({ queryKey: followUpFormKeys.list(), queryFn: followUpFormApi.list });

  // Les notifications périodiques n'existent pas encore.
  if (filter === PERIODIC_FILTER) {
    return <EmptyStatePlaceholder icon={BellRing} title="Aucune notification périodique" />;
  }
  if (query.isPending) {
    return <LoadingSkeleton variant="cards" label="Chargement des notifications" />;
  }
  if (query.isError) {
    return (
      <ErrorStatePlaceholder
        title="Les notifications n'ont pas pu être chargées"
        description={getApiErrorMessage(query.error, "Réessayez dans un instant.")}
        onRetry={() => void query.refetch()}
      />
    );
  }
  if (query.data.length === 0) {
    return (
      <EmptyStatePlaceholder
        icon={ClipboardList}
        title="Aucun formulaire de suivi"
        description="Créez le formulaire de suivi d'un parcours."
      >
        <PermissionGuard action="write" object="parcours">
          <Link className="btn btn-primary" to={newFollowUpFormPath}>
            <PlusCircle className="size-5" aria-hidden="true" />
            Créer un formulaire
          </Link>
        </PermissionGuard>
      </EmptyStatePlaceholder>
    );
  }

  const term = normalizeSearchText(search.trim());
  const forms = query.data.filter((form) =>
    [
      form.parcours.title,
      form.parcours.formation.title,
      ...form.questions.map((question) => question.label),
    ].some((value) => normalizeSearchText(value).includes(term)),
  );
  const totalPages = Math.max(1, Math.ceil(forms.length / limit));
  const currentPage = Math.min(page, totalPages);

  return (
    <>
      {/* Sans formulaire, la création est proposée au centre par l'état vide. */}
      <div className="flex justify-end">
        <PermissionGuard action="write" object="parcours">
          <Link className="btn btn-outline btn-primary btn-sm" to={newFollowUpFormPath}>
            <PlusCircle className="size-4" aria-hidden="true" />
            Créer un formulaire
          </Link>
        </PermissionGuard>
      </div>
      <MultiCriteriaSearch
        value={search}
        onChange={(value) => {
          setSearch(value);
          setPage(1);
        }}
        criteria={["parcours", "formation", "question"]}
        placeholder="Rechercher une notification..."
      />
      {forms.length === 0 ? (
        <EmptyStatePlaceholder title="Aucune notification ne correspond à votre recherche" />
      ) : (
        <>
          <section className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2 xl:grid-cols-3">
            {forms.slice((currentPage - 1) * limit, currentPage * limit).map((form) => (
              <FollowUpFormCard key={form.id} form={form} onDelete={setFormToDelete} />
            ))}
          </section>
          <TablePagination
            currentPage={currentPage}
            maxPage={totalPages}
            itemsPerPage={limit}
            leftText={`Notifications : ${formatNumber(forms.length)}`}
            onSetCurrentPage={setPage}
            onSetItemsPerPage={(value) => {
              setLimit(value);
              setPage(1);
            }}
            onSetPreviousPage={() => setPage(Math.max(1, currentPage - 1))}
            onSetNextPage={() => setPage(Math.min(totalPages, currentPage + 1))}
          />
        </>
      )}
      {formToDelete && (
        <DeleteFollowUpFormModal form={formToDelete} onClose={() => setFormToDelete(null)} />
      )}
    </>
  );
};

export default NotificationsList;
