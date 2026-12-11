import { useId } from "react";

import type { Capability, CapabilityState } from "../../helpers/capabilities";

type CapabilityFieldProps = {
  capability: Capability;
  state: CapabilityState;
  disabled: boolean;
  onChange: (state: CapabilityState) => void;
};

export default function CapabilityField({
  capability,
  state,
  disabled,
  onChange,
}: Readonly<CapabilityFieldProps>) {
  const id = useId();
  const hintId = `${id}-hint`;
  const hasHint = Boolean(capability.description) || state === "partial";

  return (
    <div className="flex items-start gap-3">
      <input
        id={id}
        type="checkbox"
        className="checkbox checkbox-primary checkbox-sm mt-0.5"
        checked={state === "granted"}
        ref={(input) => {
          if (input) input.indeterminate = state === "partial";
        }}
        disabled={disabled}
        aria-describedby={hasHint ? hintId : undefined}
        onChange={(event) =>
          onChange(event.target.checked ? "granted" : "denied")
        }
      />
      <div className="flex min-w-0 flex-col gap-1">
        <label htmlFor={id} className="text-sm">
          {capability.label}
        </label>
        {hasHint ? (
          <div id={hintId} className="text-xs text-base-content/60">
            {capability.description ? <p>{capability.description}</p> : null}
            {state === "partial" ? (
              <p>Partiellement accordé. Cochez pour tout accorder.</p>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
