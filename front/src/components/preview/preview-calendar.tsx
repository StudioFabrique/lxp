
import { localeDate } from "../../utils/helpers/locale-date";
import CourseDates from "../../features/course/interfaces/course-dates";
import EditIcon from "../UI/svg/edit-icon";
import BoxWrapper from "../wrappers/BoxWrapper";
import PreviewSection from "./preview-section";
import PreviewField from "./preview-field";

interface PreviewCalendarProps {
  dates: CourseDates[];
  onEdit: (id: number) => void;
}

const PreviewCalendar = (props: PreviewCalendarProps) => {
  const { dates } = props;

  return (
    <BoxWrapper>
      <span className="w-full flex justify-between items-center">
        <h2 className="text-xl font-bold">Calendrier</h2>
        <div className="w-6 h-6 text-primary" onClick={() => props.onEdit(5)}>
          <EditIcon />
        </div>
      </span>
      {dates && dates.length > 0 ? (
        <ul className="flex flex-col gap-y-2">
          {dates.map((date) => (
            <li key={date.id}>
              <PreviewSection>
                <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                  <PreviewField label="Début" value={localeDate(date.minDate)} />
                  <PreviewField label="Fin" value={localeDate(date.maxDate)} />
                  <PreviewField
                    label="Synchrone"
                    value={date.synchroneDuration}
                  />
                  <PreviewField
                    label="Asynchrone"
                    value={date.asynchroneDuration}
                  />
                </dl>
              </PreviewSection>
            </li>
          ))}
        </ul>
      ) : (
        <p>Aucune date choisie à ce jour</p>
      )}
    </BoxWrapper>
  );
};

export default PreviewCalendar;
