import BoxWrapper from "../../../../../../src/components/wrappers/BoxWrapper";
import ContenuItem from "./contenu-item";
import ContenuModulesModal from "./contenu-modules-modal";
import Module from "../../../../../../src/utils/interfaces/module";
import ContenuDetail from "./contenu-detail/contenu-detail";
import ContenuDetailHeader from "./contenu-detail/contenu-detail-header";
import { useContext, useMemo, useState } from "react";
import { Link, useParams } from "react-router";
import userBelongsToContacts from "../../../../../utils/helpers/user-belongs-to-contacts";
import { AuthContext } from "../../../../../store/AuthProvider";
import PermissionGuard from "../../../../../components/guards/PermissionGuard";
import { useParcoursQuery } from "../../../hooks/useParcoursQuery";
import { AbilityContext } from "../../../../../rbac/AbilityProvider";
import { BookOpen, Edit, Plus } from "lucide-react";
import { cn } from "../../../../../utils/cn";
import { sortModulesByStartDate } from "../../../helpers/sort-modules-by-start-date";
import {
  getModulesLabel,
  getUserArea,
} from "../../../../../utils/helpers/user-role";
import { formatNumber } from "../../../../../utils/helpers/format-number";

type ContenuProps = {
  modules: Module[];
};

const INITIAL_MODULE_COUNT = 5;

const Contenu = ({ modules }: ContenuProps) => {
  const sortedModules = useMemo(
    () => sortModulesByStartDate(modules),
    [modules],
  );
  const [isModulesModalOpen, setIsModulesModalOpen] = useState(false);
  const hiddenModuleCount = sortedModules.length - INITIAL_MODULE_COUNT;
  const { user } = useContext(AuthContext);
  const isStudent = getUserArea(user) === "student";
  const ability = useContext(AbilityContext);
  const { id: parcoursId } = useParams();
  const { data: parcours } = useParcoursQuery(
    parcoursId ? Number(parcoursId) : undefined,
  );

  const [selectedModuleState, setSelectedModule] = useState<Module | null>(
    null,
  );
  const requestedModule = sortedModules.find(
    (module) => module.id === selectedModuleState?.id,
  );
  const initialModules = sortedModules.slice(0, INITIAL_MODULE_COUNT);
  const selectedModule =
    requestedModule && (!isStudent || requestedModule.courses?.length)
      ? requestedModule
      : (initialModules.find(
          (module) => !isStudent || module.courses?.length,
        ) ?? null);
  // Un module choisi hors de la liste réduite y remonte en tête, à la place du dernier.
  const displayedModules =
    selectedModule && !initialModules.includes(selectedModule)
      ? [selectedModule, ...initialModules.slice(0, -1)]
      : initialModules;

  const canEditParcoursContent =
    parcours?.canManage !== false &&
    (ability.can("update", "parcours") ||
      userBelongsToContacts(user, parcours?.contacts));
  const canEditModule =
    ability.can("update", "module") ||
    userBelongsToContacts(user, selectedModule?.contacts);

  return (
    <BoxWrapper>
      <div className="flex flex-col gap-y-6">
        <span className="flex justify-between">
          <h2 className="flex items-center gap-2 text-2xl font-bold text-primary select-none">
            <BookOpen className="size-6 shrink-0" aria-hidden="true" />
            {getModulesLabel(user, "Contenu du parcours")}
          </h2>
          {canEditParcoursContent && (
            <div>
              <PermissionGuard action="update" object="parcours">
                <Link
                  to={`/admin/parcours/edit/${parcoursId}?step=4&moduleId=${selectedModule?.id}`}
                  className="btn btn-primary text-base-100"
                >
                  <Edit className="h-5 w-5" />
                  Modifier ce module
                </Link>
              </PermissionGuard>
            </div>
          )}
        </span>
        <div
          data-testid="contenu-section"
          className="grid grid-cols-1 lg:grid-cols-2 gap-x-10 gap-y-5"
        >
          <div className="flex flex-col gap-y-2">
            {displayedModules.map((module) => (
              <ContenuItem
                key={module.id}
                module={module}
                isStudent={isStudent}
                selectedModuleId={selectedModule?.id}
                iterationCount={sortedModules.indexOf(module) + 1}
                setSelectedModule={setSelectedModule}
              />
            ))}
            {hiddenModuleCount > 0 ? (
              <button
                type="button"
                className="btn btn-sm btn-ghost text-primary self-center transition hover:scale-105 hover:bg-primary hover:text-primary-content"
                onClick={() => setIsModulesModalOpen(true)}
                aria-haspopup="dialog"
              >
                {`Afficher plus (${formatNumber(hiddenModuleCount)})`}
              </button>
            ) : null}
            {canEditParcoursContent && (
              <PermissionGuard action="update" object="parcours">
                <Link
                  to={`/admin/parcours/edit/${parcoursId}?step=4&create=true`}
                  className={cn("btn h-20 w-full", {
                    "btn-dash": sortedModules.length === 0,
                  })}
                >
                  <Plus className="h-5 w-5" />
                  <span className="font-semibold">Créer un nouveau module</span>
                </Link>
              </PermissionGuard>
            )}
          </div>
          {selectedModule?.id && (
            <div className="flex flex-col gap-y-4">
              <ContenuDetailHeader
                imageModuleHeader={selectedModule.thumb}
                title={selectedModule.title}
              />
              <ContenuDetail
                key={selectedModule.id}
                isStudent={isStudent}
                canEdit={canEditModule}
                parcoursId={Number(parcoursId)}
                moduleId={selectedModule.id}
              />
            </div>
          )}
        </div>
      </div>
      {isModulesModalOpen ? (
        <ContenuModulesModal
          modules={sortedModules}
          isStudent={isStudent}
          selectedModuleId={selectedModule?.id}
          onSelect={setSelectedModule}
          onClose={() => setIsModulesModalOpen(false)}
        />
      ) : null}
    </BoxWrapper>
  );
};

export default Contenu;
