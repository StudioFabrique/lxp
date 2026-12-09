import { formatTitle } from "../../../utils/helpers/text-helpers";
import type { NotificationAudience } from "../notification.types";

type Props = { audience: NotificationAudience; groupName: string | null };

const AudienceBadge = ({ audience, groupName }: Props) => (
  <span className="badge badge-neutral max-w-full truncate">
    {audience === "group" && `Groupe : ${formatTitle(groupName ?? "")}`}
    {audience === "students" && "Étudiants"}
    {audience === "teachers" && "Formateurs"}
  </span>
);

export default AudienceBadge;
