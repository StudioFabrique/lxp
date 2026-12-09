import { ChevronDown, GraduationCap, Presentation, Users } from "lucide-react";
import type { NotificationAudience } from "../notification.types";

const audiences = [
  { value: "students", label: "Étudiants", icon: GraduationCap },
  { value: "teachers", label: "Formateurs", icon: Presentation },
  { value: "group", label: "Un groupe", icon: Users },
] as const;

const AudienceDropdown = ({ onChoose }: { onChoose: (audience: NotificationAudience) => void }) => (
  <div className="dropdown dropdown-end">
    <button type="button" tabIndex={0} className="btn btn-primary btn-sm" aria-haspopup="menu">
      <Users className="size-4" aria-hidden="true" />
      Ajouter des destinataires
      <ChevronDown className="size-4" aria-hidden="true" />
    </button>
    <ul
      tabIndex={0}
      className="menu dropdown-content z-20 mt-1 w-52 rounded-box border border-base-300 bg-base-100 p-2 shadow-sm"
    >
      {audiences.map(({ value, label, icon: Icon }) => (
        <li key={value}>
          <button
            type="button"
            onClick={(event) => {
              // Le menu reste ouvert tant qu'il garde le focus.
              event.currentTarget.blur();
              onChoose(value);
            }}
          >
            <Icon className="size-4" aria-hidden="true" />
            {label}
          </button>
        </li>
      ))}
    </ul>
  </div>
);

export default AudienceDropdown;
