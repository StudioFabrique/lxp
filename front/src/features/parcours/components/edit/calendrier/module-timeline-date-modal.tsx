import { formatTitle } from "../../../../../utils/helpers/text-helpers";
import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { LoaderCircle } from "lucide-react";
import { usePendingAction } from "../../../../../hooks/usePendingAction";

import { normalizeImageSource } from "../../../../../../src/utils/images/image-source";
import { formatDateToYYYYMMDD } from "../../../../../utils/helpers/convert-date";
import DatePicker from "./date-picker";
import {
  getInitialTimelineDates,
  validateTimelineDates,
} from "./module-timeline-date-modal.helpers";
import { parcoursApi } from "../../../api/parcours.api";
import type Module from "../../../../../utils/interfaces/module";
import { useQueryClient } from "@tanstack/react-query";
import { useParams } from "react-router";
import { parcoursKeys } from "../../../api/parcours.keys";
import ModifiedIndicator from "../../../../../components/form/ModifiedIndicator";
import DisabledReason from "../../../../../components/UI/disabled-reason";
import { NO_CHANGES_REASON } from "../../../../../components/form/save-block-reasons";
import { confirmChanges } from "../../../../../components/UI/changes-confirmation/confirm-changes";
import { describeChanges } from "../../../../../components/UI/changes-confirmation/describe-changes";
import { useUnsavedChanges } from "../../../../../components/UI/unsaved-changes/useUnsavedChanges";

interface Props {
  datesParcours: { startDate: Date; endDate: Date };
  modalId: string;
  isOpen: boolean;
  onClose: () => void;
  currentModule: Module | null;
}

const ModuleTimelineDateModal = ({
  datesParcours,
  modalId,
  isOpen,
  onClose,
  currentModule,
}: Props) => {
  const { id } = useParams();
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const { isPending: isSaving, run } = usePendingAction();

  const modalRef = useRef<HTMLDialogElement>(null);

  const [datesModule, setDatesModule] = useState({
    minDate: "",
    maxDate: "",
  });

  // Sync state with currentModule
  const setInitDates = useCallback(() => {
    if (currentModule) {
      setDatesModule(getInitialTimelineDates(currentModule, datesParcours));
    }
  }, [currentModule, datesParcours]);

  const handleSetDates = (id: string, date: string) => {
    const newMinDate = id === "minDate" ? date : datesModule.minDate;
    const newMaxDate = id === "maxDate" ? date : datesModule.maxDate;

    setDatesModule({
      minDate: newMinDate,
      maxDate: newMaxDate,
    });

    setError(
      validateTimelineDates(
        { minDate: newMinDate, maxDate: newMaxDate },
        datesParcours,
      ),
    );
  };

  const listChanges = () => {
    if (!currentModule) return [];
    const day = {
      format: (value: unknown) =>
        String(value ?? "").split("-").reverse().join("/") || "Vide",
    };
    const changes = describeChanges(
      getInitialTimelineDates(currentModule, datesParcours),
      datesModule,
      {
        minDate: { label: "Date de début", ...day },
        maxDate: { label: "Date de fin", ...day },
      },
    );
    return changes;
  };
  useUnsavedChanges(() =>
    isOpen ? listChanges() : [],
  );

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (error || !currentModule?.id || isSaving) return;
    const moduleId = currentModule.id;
    const changes = listChanges();
    if (!(await confirmChanges(changes))) return;

    void run(async () => {
      try {
        await parcoursApi.mutations.updateModuleCalendarDates({
          moduleId,
          minDate: datesModule.minDate,
          maxDate: datesModule.maxDate,
        });
        await queryClient.invalidateQueries({
          queryKey: parcoursKeys.detail(Number(id)),
        });
        toast.success("Dates mises à jour");
        modalRef.current?.close();
      } catch {
        toast.error("Erreur lors de la mise à jour des dates");
      }
    });
  };

  useEffect(() => {
    if (currentModule && isOpen && modalRef.current) {
      modalRef.current.showModal();
    }
  }, [currentModule, isOpen]);

  useEffect(() => {
    setInitDates();
  }, [setInitDates]);

  if (!currentModule) return null;

  const savedDates = getInitialTimelineDates(currentModule, datesParcours);
  // Sans dates enregistrées, les dates proposées restent à valider.
  const isUnchanged =
    Boolean(currentModule.minDate && currentModule.maxDate) &&
    datesModule.minDate === savedDates.minDate &&
    datesModule.maxDate === savedDates.maxDate;

  return (
    <dialog
      id={modalId}
      className="modal"
      ref={modalRef}
      onClose={onClose}
      // Pas de fermeture (Échap) pendant l'enregistrement.
      onCancel={(event) => {
        if (isSaving) event.preventDefault();
      }}
    >
      <div className="modal-box p-0 bg-transparent shadow-none w-full max-w-md overflow-visible">
        <div className="card bg-base-100 shadow-xl w-full">
          {/* --- CARD IMAGE --- */}
          {currentModule.thumb && (
            <figure className="h-48 w-full relative overflow-hidden bg-base-200">
              <img
                src={normalizeImageSource(currentModule.thumb)}
                alt={formatTitle(currentModule.title)}
                className="w-full h-full object-cover transition-transform hover:scale-105 duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent"></div>
              <h2 className="absolute bottom-4 left-4 text-white text-2xl font-bold drop-shadow-md">
                {formatTitle(currentModule.title)}
              </h2>
            </figure>
          )}

          {/* --- CARD BODY (FORM) --- */}
          <div className="card-body gap-4">
            {!currentModule.thumb && (
              <h2 className="card-title text-2xl">{formatTitle(currentModule.title)}</h2>
            )}

            <p className="text-sm text-base-content/70">
              Modifiez les dates de disponibilité pour ce module.
            </p>

            <div className="flex flex-col gap-4">
              <DatePicker
                id="minDate"
                label="Date de début *"
                labelAddon={<ModifiedIndicator previous={savedDates.minDate} when={datesModule.minDate !== savedDates.minDate} />}
                value={datesModule.minDate}
                min={formatDateToYYYYMMDD(datesParcours.startDate)}
                max={datesModule.maxDate}
                onChange={(date) => handleSetDates("minDate", date)}
              />
              <DatePicker
                id="maxDate"
                label="Date de fin *"
                labelAddon={<ModifiedIndicator previous={savedDates.maxDate} when={datesModule.maxDate !== savedDates.maxDate} />}
                value={datesModule.maxDate}
                min={datesModule.minDate}
                max={formatDateToYYYYMMDD(datesParcours.endDate)}
                onChange={(date) => handleSetDates("maxDate", date)}
              />
            </div>

            {/* Error Message */}
            <div className="h-6 text-xs text-error font-semibold">{error}</div>

            {/* --- CARD ACTIONS --- */}
            <div className="card-actions justify-end mt-4">
              <form method="dialog">
                <button type="submit" className="btn btn-ghost hover:bg-base-200" disabled={isSaving}>
                  Annuler
                </button>
              </form>
              <DisabledReason reason={isUnchanged ? NO_CHANGES_REASON : (error ?? undefined)}>
<button
                onClick={handleSubmit}
                className="btn btn-primary text-primary-content"
                disabled={isUnchanged || !!error || isSaving}
              >
                {isSaving && <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />}
                Sauvegarder
              </button>
</DisabledReason>
            </div>
          </div>
        </div>
      </div>

      {/* Backdrop to close */}
      <form method="dialog" className="modal-backdrop">
        <button type="submit" disabled={isSaving}>close</button>
      </form>
    </dialog>
  );
};

export default ModuleTimelineDateModal;
