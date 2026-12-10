import { formatTitle } from "../../../../../utils/helpers/text-helpers";

import { useCourseSelector } from "../../../store/CourseContext";
import PreviewSection from "../../../../../components/preview/preview-section";
import PreviewField from "../../../../../components/preview/preview-field";
import EditIcon from "../../../../../../src/components/UI/svg/edit-icon";
import BoxWrapper from "../../../../../../src/components/wrappers/BoxWrapper";
import Course from "../../../../../../src/utils/interfaces/course";
import ContactsList from "../../../../parcours/components/edit/preview/contacts-list.component";
import TagsList from "../../../../parcours/components/edit/preview/tags-list.component";
import { useRoleLabels } from "../../../../role/hooks/useRoleLabels";

interface CoursePreviewInfosProps {
  onEdit: (id: number) => void;
}

const CoursePreviewInfos = (props: CoursePreviewInfosProps) => {
  const { teamLabel } = useRoleLabels();
  const course = useCourseSelector((state) => state.course) as Course;

  return (
    <BoxWrapper>
      <div className="flex flex-col gap-y-8">
        <span className="w-full flex justify-between items-center">
          <h2 className="text-xl font-bold">Informations</h2>
          <div
            className="w-6 h-6 text-primary cursor-pointer"
            onClick={() => props.onEdit(1)}
          >
            <EditIcon />
          </div>
        </span>
        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
          <PreviewSection>
            <dl className="flex flex-col gap-4">
              <PreviewField
                label="Module"
                value={formatTitle(course?.module?.title)}
              />
              <PreviewField
                label="Titre du cours"
                value={formatTitle(course?.title)}
              />
              <PreviewField
                label="Description du cours"
                value={course?.description}
                className="max-h-[35vh] overflow-auto"
              />
              <PreviewField
                label="Classe virtuelle"
                value={course?.virtualClass}
              />
            </dl>
          </PreviewSection>
          <div className="flex min-w-0 flex-col gap-4">
            <PreviewSection title={teamLabel}>
              <ContactsList contactsList={course?.contacts ?? []} />
            </PreviewSection>
            <PreviewSection title="Tags">
              {course?.tags?.length ? (
                <TagsList tagsList={course.tags} />
              ) : (
                <p className="text-sm text-base-content/60">Aucun tag</p>
              )}
            </PreviewSection>
          </div>
        </div>
      </div>
    </BoxWrapper>
  );
};

export default CoursePreviewInfos;
