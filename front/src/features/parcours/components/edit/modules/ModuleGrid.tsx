import { useEffect, useState, type ReactNode } from "react";
import { Pencil, Trash2 } from "lucide-react";

import EmptyStatePlaceholder from "../../../../../components/UI/empty-state-placeholder";
import BoxWrapper from "../../../../../components/wrappers/BoxWrapper";
import PermissionGuard from "../../../../../components/guards/PermissionGuard";
import type Contact from "../../../../../utils/interfaces/contact";
import type Skill from "../../../../../utils/interfaces/skill";
import type { ModuleData } from "../../../interfaces/new-module";
import AssignModuleContactsModal from "./AssignModuleContactsModal";
import AssignModuleSkillsModal from "./AssignModuleSkillsModal";
import ModuleCard from "./ModuleCard";

type ModuleGridProps = {
  modules: ModuleData[];
  isLoading?: boolean;
  parcoursContacts: Contact[];
  parcoursSkills: Skill[];
  isAssigningContacts: boolean;
  isAssigningSkills: boolean;
  removingContact: { moduleId: number; contactId: number } | null;
  removingSkill: { moduleId: number; skillId: number } | null;
  lockedContactId?: number;
  highlightedModuleId?: number | null;
  emptyMessage: string;
  /** Actions affichées en tête du cadre lorsque la liste est vide. */
  emptyStateHeader?: ReactNode;
  onUpdate: (module: ModuleData) => void;
  onDelete: (id: number) => void;
  onAssignContacts: (
    moduleId: number,
    contactIds: number[],
  ) => Promise<boolean>;
  onAssignSkills: (moduleId: number, skillIds: number[]) => Promise<boolean>;
  onRemoveContact: (moduleId: number, contactId: number) => Promise<boolean>;
  onRemoveSkill: (moduleId: number, skillId: number) => Promise<boolean>;
};

export default function ModuleGrid({
  modules,
  isLoading = false,
  parcoursContacts,
  parcoursSkills,
  isAssigningContacts,
  isAssigningSkills,
  removingContact,
  removingSkill,
  lockedContactId,
  highlightedModuleId,
  emptyMessage,
  emptyStateHeader,
  onUpdate,
  onDelete,
  onAssignContacts,
  onAssignSkills,
  onRemoveContact,
  onRemoveSkill,
}: Readonly<ModuleGridProps>) {
  const [moduleForContacts, setModuleForContacts] = useState<ModuleData | null>(
    null,
  );
  const [moduleForSkills, setModuleForSkills] = useState<ModuleData | null>(
    null,
  );

  useEffect(() => {
    if (highlightedModuleId == null) return;

    document
      .getElementById(`parcours-module-${highlightedModuleId}`)
      ?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [highlightedModuleId, modules]);

  if (isLoading && modules.length === 0) {
    return (
      <output
        aria-label="Chargement des modules associés"
        className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2 xl:grid-cols-3"
      >
        <span className="sr-only">Chargement des modules associés…</span>
        {Array.from({ length: 3 }, (_, index) => (
          <div
            key={index}
            aria-hidden="true"
            className="overflow-hidden rounded-box border border-base-300 bg-base-100"
          >
            <div className="skeleton h-24 w-full rounded-none" />
            <div className="space-y-3 p-4">
              <div className="skeleton h-5 w-2/3" />
              <div className="skeleton h-4 w-1/3" />
              <div className="skeleton mt-5 h-10 w-full" />
              <div className="skeleton h-10 w-4/5" />
            </div>
          </div>
        ))}
      </output>
    );
  }

  if (modules.length === 0) {
    return (
      <BoxWrapper>
        {emptyStateHeader}
        <EmptyStatePlaceholder title={emptyMessage} withBorder={false} />
      </BoxWrapper>
    );
  }

  return (
    <>
      <section className="grid grid-cols-1 auto-rows-fr gap-5 lg:grid-cols-2 xl:grid-cols-3">
        {modules.map((module) => (
          <ModuleCard
            key={module.id}
            module={module}
            highlighted={highlightedModuleId === module.id}
            headerAction={
              <div className="flex items-center gap-1">
                <PermissionGuard action="update" object="module">
                  <button
                    type="button"
                    className="btn btn-square btn-sm border-0 bg-base-100/90 text-base-content shadow-sm tooltip tooltip-bottom tooltip-end transition hover:scale-110 hover:bg-primary hover:text-primary-content"
                    data-tip="Modifier les informations du module"
                    aria-label={`Modifier le module ${module.title}`}
                    onClick={() => onUpdate(module)}
                  >
                    <Pencil className="size-[1.2em]" />
                  </button>
                </PermissionGuard>
                <PermissionGuard action="delete" object="module">
                  <button
                    type="button"
                    className="btn btn-square btn-sm border-0 bg-base-100/90 text-error shadow-sm tooltip tooltip-left transition hover:scale-110 hover:bg-error hover:text-error-content"
                    data-tip="Supprimer le module"
                    aria-label={`Supprimer le module ${module.title}`}
                    onClick={() => onDelete(module.id)}
                  >
                    <Trash2 className="size-[1.2em]" />
                  </button>
                </PermissionGuard>
              </div>
            }
            onAssignContacts={setModuleForContacts}
            onAssignSkills={setModuleForSkills}
            removingContactId={
              removingContact?.moduleId === module.id
                ? removingContact.contactId
                : null
            }
            removingSkillId={
              removingSkill?.moduleId === module.id
                ? removingSkill.skillId
                : null
            }
            isRemovingContact={removingContact !== null}
            isRemovingSkill={removingSkill !== null}
            lockedContactId={lockedContactId}
            onRemoveContact={(contactId) =>
              void onRemoveContact(module.id, contactId)
            }
            onRemoveSkill={(skillId) => void onRemoveSkill(module.id, skillId)}
          />
        ))}
      </section>

      {moduleForContacts ? (
        <AssignModuleContactsModal
          module={moduleForContacts}
          parcoursContacts={parcoursContacts}
          isSubmitting={isAssigningContacts}
          onClose={() => setModuleForContacts(null)}
          onSubmit={async (contactIds) => {
            const success = await onAssignContacts(
              moduleForContacts.id,
              contactIds,
            );
            if (success) setModuleForContacts(null);
          }}
        />
      ) : null}

      {moduleForSkills ? (
        <AssignModuleSkillsModal
          module={moduleForSkills}
          parcoursSkills={parcoursSkills}
          isSubmitting={isAssigningSkills}
          onClose={() => setModuleForSkills(null)}
          onSubmit={async (skillIds) => {
            const success = await onAssignSkills(moduleForSkills.id, skillIds);
            if (success) setModuleForSkills(null);
          }}
        />
      ) : null}
    </>
  );
}
