/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useState } from "react";
import { useCourseSelector } from "../../../store/CourseContext";
import toast from "react-hot-toast";
import { useQuery } from "@tanstack/react-query";

import RightSideDrawer from "../../../../../components/UI/right-side-drawer/right-side-drawer";
import Tag from "../../../../../../src/utils/interfaces/tag";
import SearchDropdown from "../../../../../../src/components/UI/search-dropdown/search-dropdown";
import LessonsTable from "./lessons-table";
import { courseApi } from "../../../api/course.api";
import TagItem from "../../../../../components/UI/tag-item/tag-item";
import LoadingSkeleton from "../../../../../components/loaders/LoadingSkeleton";
import EmptyStatePlaceholder from "../../../../../components/UI/empty-state-placeholder";
import ErrorStatePlaceholder from "../../../../../components/UI/error-state-placeholder";
import { getApiErrorMessage } from "../../../../../utils/helpers/api-error-message";
import { FileQuestion } from "lucide-react";

interface LessonsInDrawerProps {
  onAddNewLessons: (lessonsIds: number[]) => void;
}

const LessonsInDrawer = (props: LessonsInDrawerProps) => {
  const tags = useCourseSelector(
    (state) => state.course?.tags
  ) as Tag[];
  const [filteredTags, setFilteredTags] = useState<Tag[]>([]);
  const [tag, setTag] = useState<Tag | null>(null);

  const { data: lessonsData, error, isPending, refetch } = useQuery({
    ...courseApi.queries.lessonsByTag(tag?.id ?? 0),
    enabled: !!tag,
  });

  const lessonsList = lessonsData?.data ?? [];

  const handleCloseDrawer = (id: string) => {
    document.getElementById(id)?.click();
  };

  const handleSearchTag = (name: string, _property: string) => {
    const selectedTag = tags.find((tag) =>
      tag.name.toLowerCase().includes(name.toLowerCase())
    );
    if (selectedTag) {
      setTag(selectedTag);
    }
  };

  const handleFilterTags = (name: string, _property: string) => {
    if (name.length > 0) {
      setFilteredTags(
        tags!.filter((tag) =>
          tag.name.toLowerCase().includes(name.toLowerCase())
        )
      );
    }
  };

  const handleResetFilter = () => {
    setFilteredTags([]);
  };

  const handleAddLessons = (lessonsIds: number[]) => {
    const updatedLessons = lessonsList.filter((lesson) =>
      lessonsIds.includes(lesson.id)
    );

    if (updatedLessons.length > 0) {
      props.onAddNewLessons(updatedLessons.map((item) => item.id!));
    }

    handleCloseDrawer("add-lessons");
    setTag(null);
  };

  useEffect(() => {
    if (error) {
      toast.error((error as any)?.message ?? "Erreur inconnue");
    }
  }, [error]);

  const renderLessons = () => {
    if (tag && isPending) {
      return <LoadingSkeleton variant="rows" label="Chargement des contenus" />;
    }
    if (tag && error) {
      return (
        <ErrorStatePlaceholder
          title="Les contenus n'ont pas pu être chargés"
          description={getApiErrorMessage(error, "Réessayez dans un instant.")}
          onRetry={() => void refetch()}
          compact
        />
      );
    }
    if (lessonsList.length > 0) {
      return <LessonsTable list={lessonsList} onAddItems={handleAddLessons} />;
    }
    return tag ? <EmptyStatePlaceholder compact withBorder={false} icon={FileQuestion} title="Aucun contenu trouvé" /> : null;
  };

  return (
    <RightSideDrawer
      id="add-lessons"
      title="Ajouter du contenu de cours"
      visible={false}
      onCloseDrawer={handleCloseDrawer}
    >
      <div className="flex flex-col gap-y-2">
        <span className="flex flex-col gap-y-4">
          <label className="text-xs text-primary" htmlFor="tag">
            Saisissez un nom de tag pour trouver des contenus qui lui sont
            associé
          </label>
          <SearchDropdown
            addItem={handleSearchTag}
            filterItems={handleFilterTags}
            filteredItems={filteredTags}
            resetFilterItems={handleResetFilter}
            property="name"
            placeHolder="Ex : HTML"
          />
        </span>
        {tag ? (
          <>
            <div className="divider" />
            <TagItem tag={tag} />
          </>
        ) : null}
        <div className="divider" />
        {renderLessons()}
      </div>
    </RightSideDrawer>
  );
};
export default LessonsInDrawer;
