import { useQuery } from "@tanstack/react-query";
import LoadingSkeleton from "../../../components/loaders/LoadingSkeleton";
import ErrorStatePlaceholder from "../../../components/UI/error-state-placeholder";
import { getApiErrorMessage } from "../../../utils/helpers/api-error-message";
import { notificationApi, notificationKeys } from "../api/notification.api";
import type { MessageFormValues } from "../notification.schema";
import { toPreviewPayload } from "../notification.schema";

type Props = { values: MessageFormValues };

/** Le vrai e-mail, rendu par le serveur avec l'habillage de l'organisme et les valeurs des destinataires. */
const MessagePreview = ({ values }: Props) => {
  const payload = toPreviewPayload(values);
  const query = useQuery({
    queryKey: notificationKeys.preview(payload),
    queryFn: () => notificationApi.preview(payload),
    // Un aperçu reflète l'organisme au moment de l'envoi : pas de réutilisation d'un ancien rendu.
    gcTime: 0,
  });

  if (query.isPending) return <LoadingSkeleton variant="panel" label="Chargement de l'aperçu" />;
  if (query.isError) {
    return (
      <ErrorStatePlaceholder
        compact
        title="L'aperçu n'a pas pu être chargé"
        description={getApiErrorMessage(query.error, "Réessayez dans un instant.")}
        onRetry={() => void query.refetch()}
      />
    );
  }
  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm text-base-content/70">
        Les prénoms et noms de tous les destinataires sont réunis ici ; chacun ne recevra que le sien.
      </p>
      <p className="text-sm font-bold break-words">Objet : {query.data.subject}</p>
      {/* `sandbox` sans valeur : le contenu saisi ne peut ni exécuter de script ni naviguer. */}
      <iframe
        title="Aperçu de l'e-mail"
        sandbox=""
        srcDoc={query.data.html}
        className="h-[28rem] w-full rounded-lg border border-base-300 bg-white"
      />
    </div>
  );
};

export default MessagePreview;
