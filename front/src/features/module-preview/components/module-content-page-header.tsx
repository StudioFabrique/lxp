import { PenBox } from "lucide-react";
import { Link } from "react-router";
import Header from "../../../components/headers/Header";
import PermissionGuard from "../../../components/guards/PermissionGuard";
import type Module from "../../../utils/interfaces/module";

type ModuleContentPageHeaderProps = {
  module?: Module;
  isStudentView: boolean;
  canEditModule: boolean;
};

export default function ModuleContentPageHeader({
  module,
  isStudentView,
  canEditModule,
}: Readonly<ModuleContentPageHeaderProps>) {
  return (
    <Header
      title="Contenu du module"
      // La page a déjà ses propres éléments collants (liste des cours, barre d'actions).
      sticky={false}
      description={
        isStudentView
          ? "Parcourir les leçons et les activités pour valider vos compétences"
          : "Créer, modifier et supprimer des leçons et des activités"
      }
    >
      {canEditModule && (
        <PermissionGuard object="lesson" action="update">
          <Link
            className="btn btn-outline btn-primary gap-2"
            to={`/admin/parcours/edit/${module?.parcoursId}?step=4&moduleId=${module?.id}&edit=true`}
          >
            <PenBox /> Modifier le module
          </Link>
        </PermissionGuard>
      )}
    </Header>
  );
}
