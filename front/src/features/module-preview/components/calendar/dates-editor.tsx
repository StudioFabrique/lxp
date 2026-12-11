import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { courseDatesListSchema } from "../../../course/course-dates.schema";
import { useFormField } from "../../../../components/form/useFormField";
import { showFormErrors } from "../../../../components/form/form-errors";
import { Trash2 } from "lucide-react";
import type CourseDates from "../../../course/interfaces/course-dates";
import { dateInputValue } from "../../hooks/use-module-calendar";
import DatePicker from "../../../../components/UI/date-picker/date-picker";
import CourseTimeFields from "../../../course/components/edit/calendar/course-time-fields";
import ModifiedIndicator from "../../../../components/form/ModifiedIndicator";
import ModifiedFieldsProvider from "../../../../components/form/ModifiedFieldsProvider";
import { useHasFormChanges } from "../../../../components/form/useHasFormChanges";
import DisabledReason from "../../../../components/UI/disabled-reason";
import { NO_CHANGES_REASON } from "../../../../components/form/save-block-reasons";
import { confirmChanges } from "../../../../components/UI/changes-confirmation/confirm-changes";
import { describeChanges } from "../../../../components/UI/changes-confirmation/describe-changes";
import { useUnsavedChanges } from "../../../../components/UI/unsaved-changes/useUnsavedChanges";

export function DatesEditor({
  dates,
  isSaving,
  onSave,
  onDelete,
}: Readonly<{
  dates: CourseDates[];
  isSaving: boolean;
  onSave: (dates: CourseDates[]) => Promise<boolean>;
  onDelete: () => void;
}>) {
  const form = useForm({
    resolver: zodResolver(courseDatesListSchema),
    defaultValues: { dates: dates.map((date) => ({ ...date })) },
  });
  const hasChanges = useHasFormChanges(form.control);
  const [draft, setDraft] = useFormField(form, "dates");
  const valid = courseDatesListSchema.safeParse({ dates: draft }).success;
  const validDates = courseDatesListSchema.safeParse({
    dates: draft.map((date) => ({
      ...date,
      startTime: undefined,
      endTime: undefined,
    })),
  }).success;
  const listChanges = ({ dates }: Parameters<Parameters<typeof form.handleSubmit>[0]>[0]) => {
    const day = {
      format: (value: unknown) =>
        dateInputValue(String(value ?? ""))
          .split("-")
          .reverse()
          .join("/"),
    };
    const changes = describeChanges(
      form.formState.defaultValues,
      { dates },
      Object.fromEntries(
        dates.flatMap((_, index) => {
          const range = dates.length > 1 ? `Plage ${index + 1} : ` : "";
          return [
            [
              `dates.${index}.minDate`,
              { label: `${range}Date de début`, ...day },
            ],
            [
              `dates.${index}.maxDate`,
              { label: `${range}Date de fin`, ...day },
            ],
            [`dates.${index}.startTime`, `${range}Heure de début`],
            [`dates.${index}.endTime`, `${range}Heure de fin`],
          ];
        }),
      ),
    );
    return changes;
  };
  useUnsavedChanges(() =>
    listChanges(form.getValues()),
  );

  return (
    <ModifiedFieldsProvider control={form.control}>
      <form
        className="flex flex-col gap-4"
        onSubmit={form.handleSubmit(async ({ dates }) => {
          if (isSaving) return;
          const changes = listChanges({ dates });
          if (await confirmChanges(changes)) await onSave(dates);
        }, showFormErrors)}
      >
        <div className="max-h-[50vh] space-y-4 overflow-y-auto">
          {draft.map((date, index) => (
            <fieldset
              key={index}
              disabled={isSaving}
              className="flex flex-col gap-3"
            >
              {draft.length > 1 && (
                <legend className="mb-2 text-sm font-medium">
                  Plage {index + 1}
                </legend>
              )}
              <div className="flex flex-col gap-4 divide-y divide-base-300">
                <div className="@container min-w-0 space-y-2 pb-4">
                  <p className="text-sm font-medium">Dates</p>
                  <div className="grid grid-cols-1 gap-3 @min-[19rem]:grid-cols-2">
                    <DatePicker
                      label="Date de début *"
                      labelAddon={
                        <ModifiedIndicator name={`dates.${index}.minDate`} />
                      }
                      display="short"
                      className="min-w-0"
                      value={dateInputValue(date.minDate)}
                      max={dateInputValue(date.maxDate)}
                      clearable={false}
                      onChange={(value) =>
                        setDraft((previous) =>
                          previous.map((item, i) =>
                            i === index
                              ? { ...item, minDate: `${value}T00:00:00.000Z` }
                              : item,
                          ),
                        )
                      }
                    />
                    <DatePicker
                      label="Date de fin *"
                      labelAddon={
                        <ModifiedIndicator name={`dates.${index}.maxDate`} />
                      }
                      display="short"
                      className="min-w-0"
                      value={dateInputValue(date.maxDate)}
                      min={dateInputValue(date.minDate)}
                      clearable={false}
                      onChange={(value) =>
                        setDraft((previous) =>
                          previous.map((item, i) =>
                            i === index
                              ? { ...item, maxDate: `${value}T00:00:00.000Z` }
                              : item,
                          ),
                        )
                      }
                    />
                  </div>
                </div>
                <div className="min-w-0">
                  <CourseTimeFields
                    startLabelAddon={
                      <ModifiedIndicator name={`dates.${index}.startTime`} />
                    }
                    endLabelAddon={
                      <ModifiedIndicator name={`dates.${index}.endTime`} />
                    }
                    startTime={date.startTime}
                    endTime={date.endTime}
                    onChange={(times) =>
                      setDraft((previous) =>
                        previous.map((item, i) =>
                          i === index ? { ...item, ...times } : item,
                        ),
                      )
                    }
                  />
                </div>
              </div>
            </fieldset>
          ))}
        </div>
        {!validDates && (
          <p role="alert" className="text-sm text-error">
            Vérifiez les dates de chaque plage.
          </p>
        )}
        <DisabledReason
          reason={
            !hasChanges
              ? NO_CHANGES_REASON
              : !valid
                ? "Vérifiez les dates et les horaires"
                : undefined
          }
          className="flex-col"
        >
          <button
            type="submit"
            className="btn btn-primary"
            disabled={isSaving || !valid || !hasChanges}
          >
            {isSaving ? "Enregistrement…" : "Enregistrer"}
          </button>
        </DisabledReason>
        <button
          type="button"
          className="btn btn-ghost text-error border-t border-base-300"
          disabled={isSaving}
          onClick={onDelete}
        >
          <Trash2 className="size-4" /> Supprimer les dates du cours
        </button>
      </form>
    </ModifiedFieldsProvider>
  );
}
