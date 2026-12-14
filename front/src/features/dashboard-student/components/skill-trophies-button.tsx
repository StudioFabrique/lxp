import { useState } from "react";
import { createPortal } from "react-dom";
import SkillBadge from "../../../components/skills/skill-badge";
import TrophyIcon from "../../../components/UI/svg/trophy-icon.component";
import Modal from "../../../components/UI/modal/modal";
import type Skill from "../../../utils/interfaces/skill";
import { cn } from "../../../utils/cn";
import { formatNumber } from "../../../utils/helpers/format-number";

type SkillTrophiesButtonProps = {
  skills?: Skill[];
  className?: string;
};

/** Bouton trophées avec pastille du nombre de badges ; ouvre la liste dans une modale. */
const SkillTrophiesButton = ({ skills = [], className }: SkillTrophiesButtonProps) => {
  const [isOpen, setIsOpen] = useState(false);
  if (skills.length === 0) return null;

  const count = formatNumber(skills.length);
  const earned = skills.filter((skill) => skill.isEarned).length;

  return (
    <>
      <div className={cn("indicator shrink-0", className)}>
        <span className="indicator-item badge badge-primary badge-sm tabular-nums">{count}</span>
        <button
          type="button"
          className="btn btn-square btn-sm border-white/20 bg-base-100/50 text-base-content backdrop-blur-sm transition-all duration-200 hover:scale-110 hover:border-primary hover:bg-base-100 hover:text-primary hover:shadow-md focus-visible:scale-110 focus-visible:outline-2 focus-visible:outline-primary"
          aria-label={`Voir les trophées (${count})`}
          aria-haspopup="dialog"
          onClick={() => setIsOpen(true)}
        >
          <span className="size-5">
            <TrophyIcon />
          </span>
        </button>
      </div>
      {isOpen &&
        createPortal(
          <Modal
            title="Trophées du cours"
            rightLabel="Fermer"
            onRightClick={() => setIsOpen(false)}
            onMinimizeClick={() => setIsOpen(false)}
            modalBoxStyle="w-11/12 max-w-lg"
          >
            <div className="flex flex-col gap-3 py-4">
              <p className="text-sm text-base-content/70">
                {`${formatNumber(earned)} obtenu${earned > 1 ? "s" : ""} sur ${count}`}
              </p>
              {skills.map((skill) => (
                <SkillBadge key={skill.id} skill={skill} size="small" card />
              ))}
            </div>
          </Modal>,
          document.body,
        )}
    </>
  );
};

export default SkillTrophiesButton;
