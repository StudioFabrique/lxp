import { PlusCircle } from "lucide-react";
import Header from "../../../../components/headers/Header";
import PermissionGuard from "../../../../components/guards/PermissionGuard";

export default function ResourcesHeader({
  onCreate,
}: Readonly<{
  onCreate: () => void;
}>) {
  return (
    <section className="contents">
      <Header
        title="Liste des ressources supplémentaires"
        description="Gérer toutes les ressources supplémentaires pour les apprenants"
      >
        <PermissionGuard action="write" object="resource">
          <button
            type="button"
            className="btn btn-outline btn-primary"
            onClick={onCreate}
          >
            <PlusCircle /> Créer une ressource
          </button>
        </PermissionGuard>
      </Header>
    </section>
  );
}
