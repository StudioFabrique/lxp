import { useContext, useMemo, useState } from "react";
import RightSideDrawer from "../../../../../components/UI/right-side-drawer/right-side-drawer";
import ParcoursFilterBadges from "../../../../../components/UI/parcours-filter-badges";

import ModuleListItem from "./ModuleListItem";
import EmptyModulePlaceholder from "./EmptyModulePlaceholder";
import { SourceModule } from "../../../interfaces/new-module";
import { AuthContext } from "../../../../../store/AuthProvider";
import { getModulesLabel } from "../../../../../utils/helpers/user-role";
import EmptyStatePlaceholder from "../../../../../components/UI/empty-state-placeholder";
import { Blocks } from "lucide-react";

type ModuleDrawerProps = {
  sourceModules: SourceModule[] | null;
  currentParcoursId: number;
  onCopyModule: (module: SourceModule) => void;
};

/**
 * Right side drawer showing available modules from the formation
 * Allows users to duplicate existing modules
 */
export default function ModuleDrawer({
  sourceModules,
  currentParcoursId,
  onCopyModule,
}: Readonly<ModuleDrawerProps>) {
  const { user } = useContext(AuthContext);
  const [selectedParcours, setSelectedParcours] = useState<string | null>(null);
  const hasModules = sourceModules && sourceModules.length > 0;
  const parcours = useMemo(
    () => sourceModules?.map((module) => module.parcours.title) ?? [],
    [sourceModules],
  );
  const filteredModules = useMemo(
    () =>
      sourceModules?.filter(
        (module) =>
          selectedParcours === null ||
          module.parcours.title === selectedParcours,
      ) ?? [],
    [selectedParcours, sourceModules],
  );

  return (
    <RightSideDrawer
      title={getModulesLabel(user, "Modules associés à la formation")}
      id="duplicate_module_drawer"
      visible={false}
    >
      {hasModules ? (
        <>
          {new Set(parcours.filter(Boolean)).size > 1 && (
            <div className="mb-4">
              <ParcoursFilterBadges
                parcours={parcours}
                selectedParcours={selectedParcours}
                onSelect={setSelectedParcours}
              />
            </div>
          )}
          {filteredModules.length > 0 ? (
            <ul className="flex flex-col gap-3 pr-1">
              {filteredModules.map((module) => (
                <ModuleListItem
                  key={module.id}
                  module={module}
                  currentParcoursId={currentParcoursId}
                  onCopyModule={onCopyModule}
                />
              ))}
            </ul>
          ) : (
            <EmptyStatePlaceholder compact withBorder={false} icon={Blocks} title="Aucun module disponible pour ce parcours" />
          )}
        </>
      ) : (
        <EmptyModulePlaceholder />
      )}
    </RightSideDrawer>
  );
}
