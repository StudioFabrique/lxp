import { useQuery } from "@tanstack/react-query";

import LoadingSkeleton from "../../../components/loaders/LoadingSkeleton";
import ChangesConfirmationModal from "../../../components/UI/changes-confirmation/ChangesConfirmationModal";
import ErrorStatePlaceholder from "../../../components/UI/error-state-placeholder";
import Modal from "../../../components/UI/modal/modal";
import { getApiErrorMessage } from "../../../utils/helpers/api-error-message";
import { roleApi, type RoleCounts } from "../api/role.api";
import {
  describeCapabilityChanges,
  getCapabilityStates,
} from "../helpers/capabilities";

type ResetRoleModalProps = {
  role: RoleCounts;
  isPending: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

export default function ResetRoleModal({
  role,
  isPending,
  onConfirm,
  onCancel,
}: Readonly<ResetRoleModalProps>) {
  const { data, isFetching, error, refetch } = useQuery({
    queryKey: ["permission-resources", role._id],
    queryFn: () => roleApi.queries.getPermissions(role._id),
    // La comparaison doit porter sur les droits actuels du rôle.
    refetchOnMount: "always",
  });
  const title = `Réinitialiser les droits de « ${role.label} »`;
  const changes = data
    ? describeCapabilityChanges(
        getCapabilityStates(data.permissions),
        getCapabilityStates(data.modelPermissions),
      )
    : [];

  if (!isFetching && !error && changes.length > 0) {
    return (
      <ChangesConfirmationModal
        title={title}
        description="Les droits suivants reviendront à ceux du modèle :"
        confirmLabel="Réinitialiser"
        changes={changes}
        isPending={isPending}
        onConfirm={onConfirm}
        onCancel={onCancel}
      />
    );
  }

  return (
    <Modal
      title={title}
      leftLabel="Fermer"
      onLeftClick={onCancel}
      modalBoxStyle="max-w-xl"
      dialogAdditionalClass="z-50"
    >
      {isFetching ? (
        <LoadingSkeleton variant="rows" label="Comparaison avec le modèle" />
      ) : error ? (
        <ErrorStatePlaceholder
          title="Impossible de comparer ce rôle à son modèle"
          description={getApiErrorMessage(error, "Réessayez dans un instant.")}
          onRetry={() => void refetch()}
          compact
        />
      ) : (
        <p className="py-5">
          Les droits de ce rôle correspondent déjà à ceux de son modèle.
        </p>
      )}
    </Modal>
  );
}
