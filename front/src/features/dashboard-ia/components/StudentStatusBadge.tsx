import type { DropoutStudent } from "../api/dashboardIA.api";

export default function StudentStatusBadge({
  student,
}: Readonly<{ student: Pick<DropoutStudent, "critical" | "effectiveLevel"> }>) {
  const [label, color] = student.critical
    ? ["Critique", "var(--color-error)"]
    : student.effectiveLevel === 2
      ? ["À surveiller", "var(--color-warning)"]
      : ["Stable", "var(--color-success)"];

  return (
    <span
      className="badge badge-sm border-base-content/10 font-semibold text-base-content"
      style={{
        backgroundColor: `color-mix(in srgb, ${color} 35%, var(--color-base-100))`,
      }}
    >
      {label}
    </span>
  );
}
