import { LoaderCircle } from "lucide-react";
import useTags from "../../../../../hooks/useTags";
import TagsList from "../../../../../components/tags/TagsList";
import AddTag from "../../../../../components/UI/add-tag";
import Tag from "../../../../../../src/utils/interfaces/tag";
import BoxWrapper from "../../../../../../src/components/wrappers/BoxWrapper";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { AxiosError } from "axios";
import toast from "react-hot-toast";
import RightSideDrawer from "../../../../../components/UI/right-side-drawer/right-side-drawer";
import { parcoursApi } from "../../../api/parcours.api";
import { useParcoursTagsQuery } from "../../../hooks/useParcoursTagsQuery";
import { parcoursKeys } from "../../../api/parcours.keys";

type Props = {
  onCreated: (tags: Tag[]) => void;
};

function CreateNewTag(props: Readonly<Props>) {
  const { data: initialTags = [] } = useParcoursTagsQuery();
  const queryClient = useQueryClient();

  const { mutate: createTags, isPending } = useMutation({
    mutationFn: (payload: { tags: { name: string; color: string }[] }) =>
      parcoursApi.mutations.createTags(payload),
    onSuccess: (data: Tag[]) => {
      queryClient.setQueryData<Tag[]>(
        parcoursKeys.availableTags(),
        (current = []) => [...current, ...data],
      );
      props.onCreated(data);
      handleCancel();
    },
    onError: (error: AxiosError<{ message?: string }>) => {
      toast.error(
        error.response?.data?.message ?? "Erreur lors de la création des tags",
      );
    },
  });

  const handleCancel = () => {
    document.getElementById("create-tags")?.click();
    resetTags();
  };

  const {
    submitTags,
    tag,
    currentTags,
    handleCheckTags,
    handleOnChange,
    handleRemoveTag,
    handleTagSubmit,
    resetTags,
  } = useTags(initialTags);

  const pendingName = tag.trim().toLocaleLowerCase();
  const pendingNameExists =
    pendingName.length > 0 &&
    initialTags.some(
      (item) => item.name.toLocaleLowerCase() === pendingName,
    );
  const canSubmit =
    handleCheckTags().length > 0 ||
    (pendingName.length > 0 && !pendingNameExists);

  const handleSubmitNewTags = () => submitTags((tags) => {
    if (isPending) return;
    createTags({ tags: tags.map(({ name, color }) => ({ name, color })) });
  });

  const showNoTagMessage =
    pendingNameExists ||
    (handleCheckTags().length === 0 && currentTags.length > 0);

  return (
    <RightSideDrawer id="create-tags" visible={false} title="Créer des tags">
      <BoxWrapper className="min-h-full">
        <span className="flex min-h-full w-full flex-1 flex-col gap-y-4 sm:w-[30rem]">
          <AddTag
            tag={tag}
            error={pendingNameExists}
            placeholder="Exemple : artisanal, technologie, industriel"
            onChangeValue={handleOnChange}
            onSubmit={handleTagSubmit}
          />
          <TagsList tagsList={currentTags} onRemove={handleRemoveTag} />
          {showNoTagMessage && (
            <p className="text-error text-xs pl-2">
              Ce nom de tag est déjà utilisé.
            </p>
          )}
          <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-4">
            <button
              className="btn btn-outline btn-primary"
              onClick={handleCancel}
            >
              Annuler
            </button>
            <button
              className="btn btn-primary"
              onClick={handleSubmitNewTags}
              disabled={!canSubmit || isPending}
            >
              {isPending && <LoaderCircle className="size-4 animate-spin" />}
              Créer les nouveaux tags
            </button>
          </div>
        </span>
      </BoxWrapper>
    </RightSideDrawer>
  );
}

export default CreateNewTag;
