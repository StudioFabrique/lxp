import { useQuery } from "@tanstack/react-query";
import { useParams } from "react-router";

import LoadingSkeleton from "../../../components/loaders/LoadingSkeleton";
import ErrorStatePlaceholder from "../../../components/UI/error-state-placeholder";
import PageWrapper from "../../../components/wrappers/PageWrapper";
import { getApiErrorMessage } from "../../../utils/helpers/api-error-message";
import { roleApi } from "../api/role.api";
import RoleCapabilitiesForm from "../components/capabilities/RoleCapabilitiesForm";

const RoleCapabilities = () => {
  const { roleId = "" } = useParams();
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["permission-resources", roleId],
    queryFn: () => roleApi.queries.getPermissions(roleId),
  });

  return (
    <PageWrapper as="main">
      {isLoading ? (
        <LoadingSkeleton variant="detail" label="Chargement des droits" />
      ) : !data ? (
        <ErrorStatePlaceholder
          title="Impossible de charger les droits de ce rôle"
          description={getApiErrorMessage(error, "Réessayez dans un instant.")}
          onRetry={() => void refetch()}
        />
      ) : (
        <RoleCapabilitiesForm
          key={data.role._id}
          role={data.role}
          permissions={data.permissions}
        />
      )}
    </PageWrapper>
  );
};

export default RoleCapabilities;
