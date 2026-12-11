import { Send } from "lucide-react";
import { useContext } from "react";
import { useSearchParams } from "react-router";
import Header from "../../../components/headers/Header";
import HeaderActions from "../../../components/headers/HeaderActions";
import ParcoursFilterBadges from "../../../components/UI/parcours-filter-badges";
import PageWrapper from "../../../components/wrappers/PageWrapper";
import { AuthContext } from "../../../store/AuthProvider";
import { hasRoleRank } from "../../../utils/helpers/user-role";
import MessagesList from "../components/MessagesList";
import NotificationsList from "../components/NotificationsList";
import {
  filterFromParam,
  filterParams,
  MESSAGES_FILTER,
  notificationFilterIcons,
  notificationFilters,
} from "../notification-filters";
import { newMessagePath } from "../notification.paths";

export default function NotificationsHome() {
  const { user } = useContext(AuthContext);
  // Les formulaires de suivi et les notifications périodiques sont réservés aux administrateurs.
  const isAdmin = hasRoleRank(user, [0, 1]);
  const [searchParams, setSearchParams] = useSearchParams();
  const filter = isAdmin ? filterFromParam(searchParams.get("filtre")) : MESSAGES_FILTER;
  const setFilter = (value: string | null) => {
    if (value) setSearchParams({ filtre: filterParams[value] }, { replace: true });
  };

  return (
    <PageWrapper as="main">
      <Header
        title="Centre des notifications"
        description={
          isAdmin
            ? "Envoyez des messages et suivez les formulaires et notifications"
            : "Envoyez des messages et consultez leur historique"
        }
      >
        <HeaderActions
          actions={[
            { label: "Envoyer une notification", icon: Send, to: newMessagePath },
          ]}
        />
      </Header>
      {isAdmin && (
        <ParcoursFilterBadges
          parcours={notificationFilters}
          icons={notificationFilterIcons}
          selectedParcours={filter}
          onSelect={setFilter}
          allowAll={false}
          keepOrder
          groupLabel="Filtres des notifications"
        />
      )}
      {filter === MESSAGES_FILTER ? (
        <MessagesList />
      ) : (
        <NotificationsList key={filter} filter={filter} />
      )}
    </PageWrapper>
  );
}
