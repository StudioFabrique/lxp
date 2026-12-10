import { CalendarClock } from "lucide-react";
import { useId, useState } from "react";
import { useController, useFormContext } from "react-hook-form";
import RightSideDrawer from "../../../components/UI/right-side-drawer/right-side-drawer";
import type { FollowUpFormValues } from "../follow-up-form.schema";
import { sendDelayLabels } from "../send-delay";
import SendDelayOptions from "./SendDelayOptions";
import ModifiedIndicator from "../../../components/form/ModifiedIndicator";

const SendDelayField = ({ endDate }: { endDate: string | null }) => {
  const id = useId();
  const [isOpen, setIsOpen] = useState(false);
  const { control } = useFormContext<FollowUpFormValues>();
  const { field } = useController({ control, name: "sendDelay" });

  return (
    <div className="flex flex-col items-start gap-1 sm:items-end">
      <button
        type="button"
        className="btn btn-outline btn-primary"
        aria-haspopup="dialog"
        onClick={() => setIsOpen(true)}
      >
        <CalendarClock className="size-5" aria-hidden="true" />
        Choisir le délai d'envoi
      </button>
      <p className="text-xs text-base-content/70">Envoi : {sendDelayLabels[field.value]}<ModifiedIndicator name="sendDelay" format={(value) => sendDelayLabels[value as keyof typeof sendDelayLabels]} /></p>
      <RightSideDrawer
        id={`${id}-send-delay`}
        title="Délai d'envoi"
        visible={false}
        isOpen={isOpen}
        onCloseDrawer={() => setIsOpen(false)}
        panelClassName="sm:w-[28rem] sm:min-w-[28rem]"
      >
        <div
          className="flex min-h-full flex-col gap-6"
          onKeyDown={(event) => {
            if (event.key === "Escape") setIsOpen(false);
            if (event.key === "Enter" && event.target instanceof HTMLInputElement) {
              event.preventDefault();
            }
          }}
        >
          <SendDelayOptions
            name={`${id}-timing`}
            value={field.value}
            endDate={endDate}
            onChange={field.onChange}
          />
          <button type="button" className="btn btn-primary mt-auto self-end" onClick={() => setIsOpen(false)}>
            Terminer
          </button>
        </div>
      </RightSideDrawer>
    </div>
  );
};

export default SendDelayField;
