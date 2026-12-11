import { CableCar } from "lucide-react";
import Skill from "../../../../../src/utils/interfaces/skill";
import BoxWrapper from "../../../../../src/components/wrappers/BoxWrapper";
import EmptyStatePlaceholder from "../../../../components/UI/empty-state-placeholder";

type Props = {
  skills: Skill[];
};

const Competences = ({ skills }: Props) => {
  return (
    <BoxWrapper className="w-full">
      <div className="flex flex-col gap-2 p-2">
        <div className="flex gap-2">
          <CableCar />
          <h3 className="text-xl font-bold">Compétences du module</h3>
        </div>
        {skills.length > 0 ? (
          <ul className="list-disc pl-5">
            {skills.map((skill) => (
              <li key={skill.id} className="first-letter:uppercase">
                {skill.description}
              </li>
            ))}
          </ul>
        ) : (
          <EmptyStatePlaceholder title="Aucune compétence" icon={CableCar} withBorder={false} compact />
        )}
      </div>
    </BoxWrapper>
  );
};

export default Competences;
