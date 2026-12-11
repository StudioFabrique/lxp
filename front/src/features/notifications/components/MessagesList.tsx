import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Mail } from "lucide-react";
import { useDeferredValue, useState } from "react";
import LoadingSkeleton from "../../../components/loaders/LoadingSkeleton";
import TablePagination from "../../../components/table/TablePagination";
import EmptyStatePlaceholder from "../../../components/UI/empty-state-placeholder";
import ErrorStatePlaceholder from "../../../components/UI/error-state-placeholder";
import MultiCriteriaSearch from "../../../components/UI/multi-criteria-search";
import { getApiErrorMessage } from "../../../utils/helpers/api-error-message";
import { formatNumber } from "../../../utils/helpers/format-number";
import { notificationApi, notificationKeys } from "../api/notification.api";
import { notificationLimits } from "../notification.schema";
import MessageCard from "./MessageCard";

const MessagesList = () => {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const params = { page, limit, search: useDeferredValue(search.trim()) };
  const query = useQuery({
    queryKey: notificationKeys.messageList(params),
    queryFn: () => notificationApi.messages(params),
    placeholderData: keepPreviousData,
  });

  if (query.isPending) {
    return <LoadingSkeleton variant="block" label="Chargement des messages" />;
  }
  if (query.isError) {
    return (
      <ErrorStatePlaceholder
        title="Les messages n'ont pas pu être chargés"
        description={getApiErrorMessage(query.error, "Réessayez dans un instant.")}
        onRetry={() => void query.refetch()}
      />
    );
  }
  const { messages, total } = query.data;
  if (total === 0 && !search) {
    return (
      <EmptyStatePlaceholder
        icon={Mail}
        title="Aucun message"
        description="Les messages envoyés apparaîtront ici."
      />
    );
  }
  const totalPages = Math.max(1, Math.ceil(total / limit));

  return (
    <>
      <MultiCriteriaSearch
        value={search}
        onChange={(value) => {
          setSearch(value.slice(0, notificationLimits.search));
          setPage(1);
        }}
        criteria={["objet", "expéditeur", "groupe"]}
        placeholder="Rechercher un message..."
      />
      {messages.length === 0 ? (
        <EmptyStatePlaceholder title="Aucun message ne correspond à votre recherche" />
      ) : (
        <>
          <section className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2 xl:grid-cols-3">
            {messages.map((message) => (
              <MessageCard key={message.id} message={message} />
            ))}
          </section>
          <TablePagination
            currentPage={page}
            maxPage={totalPages}
            itemsPerPage={limit}
            leftText={`Messages : ${formatNumber(total)}`}
            onSetCurrentPage={setPage}
            onSetItemsPerPage={(value) => {
              setLimit(value);
              setPage(1);
            }}
            onSetPreviousPage={() => setPage(Math.max(1, page - 1))}
            onSetNextPage={() => setPage(Math.min(totalPages, page + 1))}
          />
        </>
      )}
    </>
  );
};

export default MessagesList;
