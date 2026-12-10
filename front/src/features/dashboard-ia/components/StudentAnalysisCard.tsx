import { User } from "lucide-react";
import HierarchicalListCard from "../../../components/UI/hierarchical-list-card/HierarchicalListCard";
import { toTitleCase } from "../../../utils/helpers/text-helpers";
import type { DropoutStudent } from "../api/dashboardIA.api";
import StudentAlertControl from "./StudentAlertControl";
import StudentIndicatorSummary from "./StudentIndicatorSummary";
import StudentStatusBadge from "./StudentStatusBadge";

export default function StudentAnalysisCard({
  student,
  canManage,
  disabled,
  pending,
  onToggle,
}: Readonly<{
  student: DropoutStudent;
  canManage: boolean;
  disabled: boolean;
  pending: boolean;
  onToggle: () => void;
}>) {
  const name = toTitleCase(student.name);

  return (
    <HierarchicalListCard
      label="Apprenant"
      title={name}
      titleIcon={<User className="size-5 text-primary" />}
      truncateTitle
      action={<StudentStatusBadge student={student} />}
      to={`/admin/user/data/${student.userId}`}
      ariaLabel={`Voir les détails et analyses de ${name}`}
      footer={
        canManage ? (
          <StudentAlertControl
            name={name}
            disabled={disabled}
            pending={pending}
            onToggle={onToggle}
          />
        ) : undefined
      }
      footerAtBottom
      // Seul le bouton intercepte le clic : le reste du pied ouvre la fiche.
      footerClassName="pointer-events-none items-end px-5 pb-3 pt-2 [&>*]:pointer-events-auto"
    >
      <StudentIndicatorSummary student={student} />
    </HierarchicalListCard>
  );
}
