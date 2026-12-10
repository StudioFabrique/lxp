import { useMemo, useState } from "react";
import { Plus, Trophy } from "lucide-react";
import { Link } from "react-router";

import EmptyStatePlaceholder from "../../../../../components/UI/empty-state-placeholder";
import Modal from "../../../../../components/UI/modal/modal";
import TrophyIcon from "../../../../../components/UI/svg/trophy-icon.component";
import type Skill from "../../../../../utils/interfaces/skill";
import type { ModuleData } from "../../../interfaces/new-module";

type Props = {
  module: ModuleData;
  parcoursSkills: Skill[];
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (skillIds: number[]) => Promise<void>;
};

export default function AssignModuleSkillsModal({
  module,
  parcoursSkills,
  isSubmitting,
  onClose,
  onSubmit,
}: Readonly<Props>) {
  const [selectedSkillIds, setSelectedSkillIds] = useState<number[]>([]);
  const assignedSkillIds = useMemo(
    () => new Set(module.skills.flatMap(({ id }) => (id ? [id] : []))),
    [module.skills],
  );
  const availableSkills = useMemo(
    () =>
      parcoursSkills.filter(
        (skill): skill is Skill & { id: number } =>
          typeof skill.id === "number" && !assignedSkillIds.has(skill.id),
      ),
    [assignedSkillIds, parcoursSkills],
  );

  const toggleSkill = (skillId: number) => {
    setSelectedSkillIds((current) =>
      current.includes(skillId)
        ? current.filter((id) => id !== skillId)
        : [...current, skillId],
    );
  };

  return (
    <Modal
      title={`Ajouter des compétences à « ${module.title} »`}
      leftLabel="Annuler"
      rightLabel="Ajouter"
      onLeftClick={onClose}
      onRightClick={() => void onSubmit(selectedSkillIds)}
      rightDisabled={selectedSkillIds.length === 0}
      rightDisabledReason={"Sélectionnez au moins une compétence"}
      isSubmitting={isSubmitting}
      modalBoxStyle="w-11/12 max-w-xl"
      dialogAdditionalClass="z-40"
    >
      <div className="mt-6">
        {availableSkills.length === 0 ? (
          // Aucune compétence à associer : la création se fait à l'étape Compétences du parcours.
          <EmptyStatePlaceholder
            compact
            withBorder={false}
            icon={Trophy}
            title="Aucune compétence à associer"
            description="Créez d'abord des compétences pour le parcours, puis revenez les associer à ce module."
          >
            <Link to="?step=3" className="btn btn-primary btn-outline btn-sm">
              <Plus className="size-4" aria-hidden="true" />
              Créer une nouvelle compétence
            </Link>
          </EmptyStatePlaceholder>
        ) : (
          <div className="max-h-80 space-y-2 overflow-y-auto pr-1">
            {availableSkills.map((skill) => (
              <label
                key={skill.id}
                className="flex cursor-pointer items-center gap-3 rounded-lg bg-base-200/60 px-3 py-3"
              >
                <input
                  type="checkbox"
                  className="checkbox checkbox-primary checkbox-sm"
                  checked={selectedSkillIds.includes(skill.id)}
                  onChange={() => toggleSkill(skill.id)}
                />
                <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-secondary/10 p-1.5">
                  {skill.badge ? (
                    <img
                      src={skill.badge}
                      alt=""
                      className="size-full object-contain"
                    />
                  ) : (
                    <span className="size-6 text-primary" aria-hidden="true">
                      <TrophyIcon />
                    </span>
                  )}
                </span>
                <span className="text-sm first-letter:uppercase">
                  {skill.description}
                </span>
              </label>
            ))}
          </div>
        )}
      </div>
    </Modal>
  );
}
