import { Award } from "lucide-react";
import BoxWrapper from "../../../../components/wrappers/BoxWrapper";
import SkillBadge from "../../../../components/skills/skill-badge";
import { useParams } from "react-router";
import { useParcoursSkills } from "../../hooks/useParcoursSkills";
import EmptyStatePlaceholder from "../../../../components/UI/empty-state-placeholder";
import CollapsibleSection from "./collapsible-section";
import CollapsiblePreviewList from "./collapsible-preview-list";

type Props = {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
};

const TITLE = "Badge & Compétences";

const Competences = ({ open, onOpenChange }: Props) => {
  const { id } = useParams();
  const { skills } = useParcoursSkills(Number(id));
  const icon = <Award className="size-5 shrink-0" aria-hidden="true" />;

  if (skills.length === 0) {
    return (
      <BoxWrapper className="h-auto">
        <h2 className="flex items-center gap-2 text-xl font-bold text-primary">
          {icon}
          {TITLE}
        </h2>
        <EmptyStatePlaceholder compact withBorder={false} icon={Award} title="Aucune compétence" />
      </BoxWrapper>
    );
  }

  return (
    <BoxWrapper className="h-auto gap-0 overflow-hidden p-0">
      <CollapsibleSection
        title={TITLE}
        icon={icon}
        className="bg-transparent"
        open={open}
        onOpenChange={onOpenChange}
        preview={
          <CollapsiblePreviewList
            items={skills.map((skill) => ({ id: skill.id, text: skill.description }))}
          />
        }
      >
        <ul className="flex max-h-96 flex-col gap-y-2 overflow-y-auto">
          {skills.map((skill) => (
            <li key={skill.id}>
              <SkillBadge skill={skill} size="small" card />
            </li>
          ))}
        </ul>
      </CollapsibleSection>
    </BoxWrapper>
  );
};

export default Competences;
