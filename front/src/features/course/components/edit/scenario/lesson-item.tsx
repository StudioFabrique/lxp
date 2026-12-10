import { formatTitle } from "../../../../../utils/helpers/text-helpers";
import { GripVertical, Trash2 } from "lucide-react";
import Lesson from "../../../../../../src/utils/interfaces/lesson";
import DocumentIcon from "../../../../../../src/components/UI/svg/document-icon";
import EditIcon from "../../../../../../src/components/UI/svg/edit-icon";
import PermissionGuard from "../../../../../components/guards/PermissionGuard";

interface LessonItemProps {
  lesson: Lesson;
  onEdit: (lesson: Lesson) => void;
  onDelete: (lesson: Lesson) => void;
}

const LessonItem = (props: LessonItemProps) => {
  return (
    <main className="w-full h-full flex gap-x-2 items-center">
      <span className="h-full flex items-cente">
        <div className="w-8 h-8 text-primary">
          <GripVertical />
        </div>
      </span>
      <article className="flex h-full w-full items-center gap-x-4 rounded-xl border border-base-300 p-4">
        <div className="flex gap-x-2">
          <div className="w-8 h-8 text-primary">
            <DocumentIcon />
          </div>
        </div>
        <p className="flex-1">{formatTitle(props.lesson.title)}</p>
      </article>
      <span className="h-fit flex flex-col gap-y-2">
        <button
          className="btn btn-primary btn-sm btn-circle rounded-md"
          onClick={() => props.onEdit(props.lesson)}
        >
          <div className="w-5 h-5">
            <EditIcon />
          </div>
        </button>
        <PermissionGuard action="delete" object="lesson">
          <button
            className="btn btn-primary btn-sm btn-circle rounded-md"
            onClick={() => props.onDelete(props.lesson)}
          >
            <Trash2 className="w-5 h-5" />
          </button>
        </PermissionGuard>
      </span>
    </main>
  );
};

export default LessonItem;
