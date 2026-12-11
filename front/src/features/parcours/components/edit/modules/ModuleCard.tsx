import { useState, type ReactNode } from "react";
import { Plus, UserPlus } from "lucide-react";

import defaultModuleImage from "../../../../../assets/images/module-default-thumb.png";
import HierarchicalListCard from "../../../../../components/UI/hierarchical-list-card/HierarchicalListCard";
import TrophyIcon from "../../../../../components/UI/svg/trophy-icon.component";
import PermissionGuard from "../../../../../components/guards/PermissionGuard";
import { cn } from "../../../../../utils/cn";
import { getContactFullName } from "../../../../../utils/helpers/contact-full-name";
import { normalizeImageSource } from "../../../../../utils/images/image-source";
import { getMissingModuleRequirements } from "../../../helpers/parcours-steps-validation";
import type { ModuleData } from "../../../interfaces/new-module";
import ModuleIncompleteBadge from "./ModuleIncompleteBadge";
import RemovableModuleItem from "./RemovableModuleItem";
import RemoveModuleItemModal from "./RemoveModuleItemModal";
import "./ModuleCard.css";
import { useRoleLabels } from "../../../../role/hooks/useRoleLabels";
import { AvatarSmall } from "../../../../../components/avatar/AvatarSmall";
import ModalSubject from "../../../../../components/UI/modal/modal-subject";

type ModuleCardProps = {
  module: ModuleData;
  highlighted?: boolean;
  headerAction?: ReactNode;
  onAssignContacts?: (module: ModuleData) => void;
  onAssignSkills?: (module: ModuleData) => void;
  isRemovingContact?: boolean;
  isRemovingSkill?: boolean;
  removingContactId?: number | null;
  removingSkillId?: number | null;
  lockedContactId?: number;
  onRemoveContact?: (contactId: number) => void;
  onRemoveSkill?: (skillId: number) => void;
};

export default function ModuleCard({
  module,
  highlighted = false,
  headerAction,
  onAssignContacts,
  onAssignSkills,
  isRemovingContact = false,
  isRemovingSkill = false,
  removingContactId,
  removingSkillId,
  lockedContactId,
  onRemoveContact,
  onRemoveSkill,
}: Readonly<ModuleCardProps>) {
  const { teamLabel } = useRoleLabels();
  const [pendingRemoval, setPendingRemoval] = useState<{
    title: string;
    message: ReactNode;
    confirm: () => void;
  } | null>(null);
  const missingRequirements = getMissingModuleRequirements(
    {
      duration: module.duration,
      contacts: module.contacts,
      skills: module.skills,
    },
    teamLabel,
  );
  const isIncomplete = missingRequirements.length > 0;
  const assignContactsLabel = `Affecter des membres « ${teamLabel} »`;
  // L'accord ne vaut que pour le libellé par défaut : un libellé personnalisé est cité.
  const teamHeading =
    teamLabel === "Équipe pédagogique"
      ? "Équipe pédagogique affectée"
      : `Membres « ${teamLabel} » affectés`;

  return (
    <article
      id={`parcours-module-${module.id}`}
      data-highlighted={highlighted || undefined}
      className={cn(
        "relative h-full scroll-m-6 rounded-box transition-shadow duration-500",
        highlighted && "module-card-highlight",
      )}
    >
      {isIncomplete ? (
        // Pastille posée sur l'angle supérieur gauche, à cheval sur la bordure.
        <>
          <div className="peer/incomplete absolute -left-1 -top-3 z-20">
            <ModuleIncompleteBadge missingRequirements={missingRequirements} />
          </div>
          {/* Halo de la couleur du badge, révélé au survol ou au focus du badge (frère `peer`). */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-10 rounded-box opacity-0 shadow-[0_0_0_2px_var(--color-warning),0_0_24px_4px_color-mix(in_oklab,var(--color-warning)_55%,transparent)] transition-opacity duration-200 peer-hover/incomplete:opacity-100 peer-focus-within/incomplete:opacity-100"
          />
        </>
      ) : null}
      <HierarchicalListCard
        label="Module"
        glowIntensity={0.5}
        title={module.title}
        truncateTitle
        headerBackgroundImage={
          normalizeImageSource(module.thumb) ?? defaultModuleImage
        }
        description={
          module.duration ? `${module.duration} heure(s)` : undefined
        }
        action={headerAction}
        // Les compétences suivent l'équipe, sans être repoussées en bas de la carte.
        footerClassName="justify-start py-2"
        footer={
          <div className="flex w-full flex-col gap-3 px-4">
            {module.skills.length > 0 || onAssignSkills ? (
              <div className="border-t border-base-300 pt-3">
                <p className="mb-2 text-xs font-semibold tracking-wide text-base-content/55">
                  Compétences
                </p>

                <div className="flex flex-wrap gap-2">
                  {module.skills.map((skill, index) => (
                    <RemovableModuleItem
                      key={skill.id ?? `${skill.description}-${index}`}
                      tooltip={skill.description}
                      removeLabel={`Retirer la compétence ${skill.description} du module ${module.title}`}
                      isRemoving={removingSkillId === skill.id}
                      disabled={isRemovingSkill}
                      onRemove={
                        onRemoveSkill && typeof skill.id === "number"
                          ? () =>
                              setPendingRemoval({
                                title: "Retirer la compétence",
                                message: (
                                  <>
                                    Voulez-vous retirer la compétence «&nbsp;
                                    <ModalSubject>
                                      {skill.description}
                                    </ModalSubject>
                                    &nbsp;» du module «&nbsp;
                                    <ModalSubject>{module.title}</ModalSubject>
                                    &nbsp;» ?
                                  </>
                                ),
                                confirm: () => onRemoveSkill(skill.id!),
                              })
                          : undefined
                      }
                    >
                      <div className="flex size-10 items-center justify-center rounded-lg bg-secondary/10 p-1.5">
                        {skill.badge ? (
                          <img
                            src={skill.badge}
                            alt=""
                            className="size-full object-contain"
                          />
                        ) : (
                          <span
                            className="size-6 text-primary"
                            aria-hidden="true"
                          >
                            <TrophyIcon />
                          </span>
                        )}
                        <span className="sr-only">{skill.description}</span>
                      </div>
                    </RemovableModuleItem>
                  ))}
                  {module.skills.length > 0 && onAssignSkills ? (
                    <PermissionGuard action="update" object="module">
                      <button
                        type="button"
                        className="btn btn-square btn-outline btn-primary border-dashed tooltip tooltip-top"
                        data-tip="Ajouter des compétences"
                        aria-label={`Ajouter des compétences au module ${module.title}`}
                        disabled={isRemovingSkill}
                        onClick={() => onAssignSkills(module)}
                      >
                        <Plus className="size-4" aria-hidden="true" />
                      </button>
                    </PermissionGuard>
                  ) : null}
                </div>
                {module.skills.length === 0 && onAssignSkills ? (
                  <PermissionGuard action="update" object="module">
                    <button
                      type="button"
                      className="btn btn-sm btn-outline btn-primary h-auto min-h-10 w-full py-2"
                      aria-label={`Ajouter des compétences au module ${module.title}`}
                      disabled={isRemovingSkill}
                      onClick={() => onAssignSkills(module)}
                    >
                      <Plus className="size-4 shrink-0" aria-hidden="true" />
                      Ajouter des compétences
                    </button>
                  </PermissionGuard>
                ) : null}
              </div>
            ) : null}
          </div>
        }
      >
        <p className="mt-2 text-xs font-semibold tracking-wide text-base-content/55">
          {teamHeading}
        </p>
        {module.contacts.length === 0 ? (
          onAssignContacts ? (
            <PermissionGuard action="update" object="module">
              <button
                type="button"
                className="btn btn-sm btn-outline btn-primary mt-2 h-auto min-h-10 w-full py-2"
                aria-label={`${assignContactsLabel} au module ${module.title}`}
                disabled={isRemovingContact}
                onClick={() => onAssignContacts(module)}
              >
                <UserPlus className="size-4 shrink-0" aria-hidden="true" />
                Affecter des membres
              </button>
            </PermissionGuard>
          ) : (
            <p className="mt-2 text-sm text-base-content/80">
              Aucun membre affecté
            </p>
          )
        ) : (
          <div className="mt-2 flex flex-wrap gap-2">
            {module.contacts.map((contact) => {
              const contactName = getContactFullName(contact);
              const isLocked = contact.id === lockedContactId;
              const canRemove =
                onRemoveContact && typeof contact.id === "number" && !isLocked;

              return (
                <RemovableModuleItem
                  key={contact.id ?? contact.idMdb}
                  tooltip={
                    isLocked
                      ? `${contactName} (affectation requise)`
                      : contactName
                  }
                  removeLabel={`Retirer le membre « ${teamLabel} » ${contactName} du module ${module.title}`}
                  isRemoving={removingContactId === contact.id}
                  disabled={isRemovingContact}
                  overlayClassName="rounded-full"
                  onRemove={
                    canRemove
                      ? () =>
                          setPendingRemoval({
                            title: `Retirer le membre « ${teamLabel} »`,
                            message: (
                              <>
                                Voulez-vous retirer{" "}
                                <ModalSubject>{contactName}</ModalSubject> du
                                module «&nbsp;
                                <ModalSubject>{module.title}</ModalSubject>
                                &nbsp;» ?
                              </>
                            ),
                            confirm: () => onRemoveContact(contact.id!),
                          })
                      : undefined
                  }
                >
                  <AvatarSmall
                    user={{
                      firstname: contact.firstname,
                      lastname: contact.lastname,
                      avatar: contact.avatar ?? undefined,
                    }}
                    noImgClassName="flex size-10 select-none items-center justify-center rounded-full bg-secondary text-sm font-semibold text-secondary-content"
                    imgClassName="size-10 rounded-full object-cover"
                  />
                  <span className="sr-only">{contactName}</span>
                </RemovableModuleItem>
              );
            })}
            {onAssignContacts ? (
              <PermissionGuard action="update" object="module">
                <button
                  type="button"
                  className="btn btn-circle btn-outline btn-primary border-dashed tooltip tooltip-top"
                  data-tip={assignContactsLabel}
                  aria-label={`${assignContactsLabel} au module ${module.title}`}
                  disabled={isRemovingContact}
                  onClick={() => onAssignContacts(module)}
                >
                  <UserPlus className="size-4" aria-hidden="true" />
                </button>
              </PermissionGuard>
            ) : null}
          </div>
        )}
      </HierarchicalListCard>
      {pendingRemoval ? (
        <RemoveModuleItemModal
          title={pendingRemoval.title}
          message={pendingRemoval.message}
          onCancel={() => setPendingRemoval(null)}
          onConfirm={() => {
            pendingRemoval.confirm();
            setPendingRemoval(null);
          }}
        />
      ) : null}
    </article>
  );
}
