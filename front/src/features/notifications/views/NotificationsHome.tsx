import { Send } from "lucide-react";
import { useSearchParams } from "react-router";
import Header from "../../../components/headers/Header";
import ParcoursFilterBadges from "../../../components/UI/parcours-filter-badges";
import PageWrapper from "../../../components/wrappers/PageWrapper";
import NotificationsList from "../components/NotificationsList";
import {
  filterFromParam,
  filterParams,
  notificationFilterIcons,
  notificationFilters,
} from "../notification-filters";

export default function NotificationsHome() {
  const [searchParams, setSearchParams] = useSearchParams();
  const filter = filterFromParam(searchParams.get("filtre"));
  const setFilter = (value: string | null) => {
    if (value) setSearchParams({ filtre: filterParams[value] }, { replace: true });
  };

  return (
    <PageWrapper as="main">
      <Header
        title="Gestion des notifications"
        description="Consultez les formulaires de suivi et les notifications périodiques"
      >
        {/* L'envoi n'est pas encore disponible. Le tooltip est porté par l'enveloppe : un bouton désactivé ne reçoit pas le survol. */}
        <span className="tooltip tooltip-left" data-tip="Bientôt disponible">
          <button type="button" className="btn btn-outline btn-primary" disabled>
            <Send className="size-5" aria-hidden="true" />
            Envoyer une notification
            <span className="sr-only">(bientôt disponible)</span>
          </button>
        </span>
      </Header>
      <ParcoursFilterBadges
        parcours={notificationFilters}
        icons={notificationFilterIcons}
        selectedParcours={filter}
        onSelect={setFilter}
        allowAll={false}
        groupLabel="Filtres des notifications"
      />
      <NotificationsList key={filter} filter={filter} />
    </PageWrapper>
  );
}
