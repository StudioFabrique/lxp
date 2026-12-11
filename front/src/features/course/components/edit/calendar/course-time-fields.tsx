import { useState, type ReactNode } from "react";
import { validCourseTimes } from "../../../helpers/course-times";
import { cn } from "../../../../../utils/cn";

function timeAfter(start: string, minutes: number) {
  const [hours, mins] = start.split(":").map(Number);
  // Les horaires quotidiens doivent rester dans la même journée.
  const end = Math.min(hours * 60 + mins + minutes, 23 * 60 + 59);
  return `${String(Math.floor(end / 60)).padStart(2, "0")}:${String(end % 60).padStart(2, "0")}`;
}

export default function CourseTimeFields({ startTime, endTime, onChange, startLabelAddon, endLabelAddon }: Readonly<{
  /** Compléments des libellés (points de modification). */
  startLabelAddon?: ReactNode;
  endLabelAddon?: ReactNode;
  startTime?: string;
  endTime?: string;
  onChange: (times: { startTime?: string; endTime?: string }) => void;
}>) {
  const [showError, setShowError] = useState(false);
  const timesInvalid = showError && !validCourseTimes(startTime, endTime);
  return <div className="@container space-y-2">
    <div className="flex flex-wrap gap-2" role="group" aria-label="Plage horaire rapide">
      {([
        { label: "Matin", startTime: "08:00", endTime: "12:00" },
        { label: "Après-midi", startTime: "13:00", endTime: "17:00" },
        { label: "Toute la journée", startTime: "08:00", endTime: "17:00" },
      ] as const).map(preset => (
        <button key={preset.label} type="button"
          className={cn("btn btn-xs", startTime === preset.startTime && endTime === preset.endTime ? "btn-primary" : "btn-outline")}
          aria-pressed={startTime === preset.startTime && endTime === preset.endTime}
          onClick={() => { setShowError(false); onChange({ startTime: preset.startTime, endTime: preset.endTime }); }}>
          {preset.label}
        </button>
      ))}
    </div>
    <div className="grid grid-cols-1 gap-3 @min-[16rem]:grid-cols-2">
      <label className="flex min-w-0 flex-col gap-1 text-sm"><span>Heure de début{startLabelAddon}</span>
        <input aria-invalid={timesInvalid} type="time" className="input input-sm w-full" value={startTime ?? ""} max="23:58"
          onBlur={() => setShowError(true)}
          onChange={e => {
            const start = e.target.value || undefined;
            setShowError(false);
            onChange({ startTime: start, endTime: start ? timeAfter(start, 120) : undefined });
          }} />
      </label>
      <label className="flex min-w-0 flex-col gap-1 text-sm"><span>Heure de fin{endLabelAddon}</span>
        <input aria-invalid={timesInvalid} type="time" className="input input-sm w-full" value={endTime ?? ""}
          disabled={!startTime} min={startTime ? timeAfter(startTime, 1) : undefined}
          onBlur={() => setShowError(true)}
          onChange={e => {
            setShowError(false);
            onChange({ startTime, endTime: e.target.value || undefined });
          }} />
      </label>
    </div>
    <p className="text-xs text-base-content/60">Ces horaires s’appliquent chaque jour de la plage de dates.</p>
    {(startTime || endTime) && <button type="button" className="btn btn-xs btn-ghost" onClick={() => onChange({ startTime: undefined, endTime: undefined })}>Retirer les horaires</button>}
    {timesInvalid && <p role="alert" className="text-sm text-error">Renseignez une heure de fin après le début.</p>}
  </div>;
}
