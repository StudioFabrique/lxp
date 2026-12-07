import { cn } from "../../../utils/cn";
import { localeDate } from "../../../utils/helpers/locale-date";
import {
  deferredSendDelays,
  sendDelayLabels,
  type SendDelay,
} from "../send-delay";

type Props = {
  name: string;
  value: SendDelay;
  endDate: string | null;
  onChange: (value: SendDelay) => void;
};

const optionClassName = (isSelected: boolean) =>
  cn(
    "flex cursor-pointer items-center gap-3 rounded-box border p-4 transition-colors",
    isSelected ? "border-primary bg-primary/10" : "border-base-300 bg-base-100",
  );

/** Envoi à la fin du parcours, ou après un délai réglé au curseur. */
const SendDelayOptions = ({ name, value, endDate, onChange }: Props) => {
  const isImmediate = value === "immediate";
  const position = isImmediate ? 0 : deferredSendDelays.indexOf(value);

  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-3 text-sm">
        Le formulaire sera envoyé aux apprenants ayant terminé le parcours.
      </legend>
      <div className="rounded-box border border-base-300 bg-base-100 p-4">
        <p className="font-bold">
          Date de fin du parcours : {endDate ? localeDate(endDate) : "non définie"}
        </p>
        <p className="text-xs text-base-content/70">
          Un apprenant a terminé lorsqu'il a fini toutes les leçons, ou au plus tard à cette date.
        </p>
      </div>
      <label className={optionClassName(isImmediate)}>
        <input
          type="radio"
          name={name}
          className="radio radio-primary radio-sm"
          checked={isImmediate}
          onChange={() => onChange("immediate")}
        />
        <span className="font-bold">{sendDelayLabels.immediate}</span>
      </label>
      <label className={optionClassName(!isImmediate)}>
        <input
          type="radio"
          name={name}
          className="radio radio-primary radio-sm"
          checked={!isImmediate}
          onChange={() => onChange(deferredSendDelays[0])}
        />
        <span className="font-bold">Après un délai</span>
      </label>
      {!isImmediate && (
        <div className="flex flex-col gap-2 px-1">
          <output className="text-center text-lg font-bold text-primary">
            {sendDelayLabels[value]}
          </output>
          <input
            type="range"
            className="range range-primary range-sm w-full"
            min={0}
            max={deferredSendDelays.length - 1}
            step={1}
            value={position}
            aria-label="Délai après la fin du parcours"
            aria-valuetext={sendDelayLabels[value]}
            onChange={(event) => onChange(deferredSendDelays[Number(event.target.value)])}
          />
          <div className="flex justify-between text-xs text-base-content/70" aria-hidden="true">
            <span>1 semaine</span>
            <span>6 mois</span>
          </div>
        </div>
      )}
    </fieldset>
  );
};

export default SendDelayOptions;
