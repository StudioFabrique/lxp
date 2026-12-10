import { FC } from "react";

import ParcoursItemCard from "../parcours-item-card";
import SkillBadge from "./skill-badge";
import SkillActions from "./skill-actions.component";
import Skill from "../../../../../../src/utils/interfaces/skill";

type Props = {
  skill: Skill;
  onUpdateSkill: (id: number) => void;
  onDeleteSkill: (id: number) => void;
};

// Même carte que les objectifs, avec le badge pour repère.
const SkillItem: FC<Props> = ({ skill, onUpdateSkill, onDeleteSkill }) => {
  return (
    <ParcoursItemCard
      leading={<SkillBadge badge={skill.badge} />}
      text={skill.description}
      actions={
        // Seules les compétences bonus se modifient et se suppriment.
        skill.isBonus ? (
          <SkillActions
            skill={skill}
            onUpdateSkill={onUpdateSkill}
            onDeleteSkill={onDeleteSkill}
          />
        ) : null
      }
    />
  );
};

export default SkillItem;

// TODO: inclure l'image par défaut
