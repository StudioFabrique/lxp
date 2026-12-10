import { localeDate } from "../../../../../utils/helpers/locale-date";
import CourseDates from "../../../interfaces/course-dates";
import { Trash2 } from "lucide-react";
import PreviewSection from "../../../../../components/preview/preview-section";
import PreviewField from "../../../../../components/preview/preview-field";

interface DatesCardProps {
  datesItem: CourseDates;
  onDeleteItem: (id: number) => void;
}

const DatesCard = (props: DatesCardProps) => {
  const { datesItem } = props;

  return (
    <article>
      <PreviewSection className="relative pr-12">
        <button
          type="button"
          className="absolute top-2 right-2 btn btn-ghost btn-sm btn-square text-error"
          onClick={() => props.onDeleteItem(datesItem.id!)}
          aria-label="Supprimer ces dates"
        >
          <Trash2 className="size-4" aria-hidden="true" />
        </button>
        <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <PreviewField label="Début" value={localeDate(datesItem.minDate)} />
          <PreviewField label="Fin" value={localeDate(datesItem.maxDate)} />
          <PreviewField label="Synchrone" value={datesItem.synchroneDuration} />
          <PreviewField
            label="Asynchrone"
            value={datesItem.asynchroneDuration}
          />
        </dl>
        <p className="text-sm text-base-content/60">
          {datesItem.startTime && datesItem.endTime
            ? `${datesItem.startTime} – ${datesItem.endTime}, chaque jour`
            : "Sans horaire"}
        </p>
      </PreviewSection>
    </article>
  );
};

export default DatesCard;
