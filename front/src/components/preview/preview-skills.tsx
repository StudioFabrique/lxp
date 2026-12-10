import Skill from "../../utils/interfaces/skill";
import TrophyIcon from "../UI/svg/trophy-icon.component";
import EditIcon from "../UI/svg/edit-icon";
import BoxWrapper from "../wrappers/BoxWrapper";
import SubBoxWrapper from "../wrappers/SubBoxWrapper";

interface PreviewSkillsProps {
  skills: Skill[];
  onEdit: (id: number) => void;
}

const PreviewSkills = (props: PreviewSkillsProps) => {
  const { skills } = props;

  return (
    <BoxWrapper>
      <span className="w-full flex justify-between items-center">
        <h2 className="text-xl font-bold">Compétences du parcours</h2>
        <button
          type="button"
          className="btn btn-ghost btn-sm btn-square text-primary"
          onClick={() => props.onEdit(3)}
          aria-label="Modifier les compétences du parcours"
        >
          <span className="size-5">
            <EditIcon />
          </span>
        </button>
      </span>
      {skills.length === 0 ? (
        <p className="text-sm text-base-content/60">
          Aucune compétence renseignée pour ce parcours.
        </p>
      ) : (
        <ul className="flex flex-col gap-y-2">
          {skills.map((skill) => (
            <li key={skill.id}>
              <SubBoxWrapper>
                <div className="flex items-center gap-3">
                  <div className="size-8 shrink-0 text-primary">
                    {skill.badge ? (
                      <img
                        className="size-full object-contain"
                        src={skill.badge}
                        alt={skill.description}
                      />
                    ) : (
                      <TrophyIcon />
                    )}
                  </div>
                  <p className="min-w-0 flex-1">{skill.description}</p>
                </div>
              </SubBoxWrapper>
            </li>
          ))}
        </ul>
      )}
    </BoxWrapper>
  );
};

export default PreviewSkills;
