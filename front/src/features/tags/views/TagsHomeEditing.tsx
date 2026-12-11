import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { tagNameSchema } from "../tag.schema";
import { useFormField } from "../../../components/form/useFormField";
import { showFormErrors } from "../../../components/form/form-errors";
import { ChangeEvent, useEffect } from "react";
import Tag from "../../../../src/utils/interfaces/tag";
import { cn } from "../../../utils/cn";
import { confirmChanges } from "../../../components/UI/changes-confirmation/confirm-changes";
import { describeChanges } from "../../../components/UI/changes-confirmation/describe-changes";

type TagsHomeEditingProps = {
  tag: Tag;
  onSubmitTag: (id: number, name: string) => void;
  onCanSubmitChange: (canSubmit: boolean) => void;
};

const TagsHomeEditing = ({
  tag,
  onSubmitTag,
  onCanSubmitChange,
}: TagsHomeEditingProps) => {
  const form = useForm({
    resolver: zodResolver(tagNameSchema),
    defaultValues: { name: tag.name },
  });
  const [tagName, setTagName] = useFormField(form, "name");
  const tagError = Boolean(form.formState.errors.name);

  const hasChanges = tagName !== tag.name;
  useEffect(() => {
    onCanSubmitChange(hasChanges);
  }, [hasChanges, onCanSubmitChange]);

  const handleChangeValue = (e: ChangeEvent<HTMLInputElement>) => {
    form.clearErrors("name");
    setTagName(e.currentTarget.value);
  };

  const handleSubmitTag = form.handleSubmit(async ({ name }) => {
    const changes = describeChanges(
      { name: tag.name },
      { name },
      {
        name: "Nom du tag",
      },
    );
    if (await confirmChanges(changes)) onSubmitTag(tag.id, name);
  }, showFormErrors);

  return (
    <form
      onSubmit={handleSubmitTag}
      className="flex flex-col items-center gap-4 py-5 px-1"
    >
      <input
        aria-invalid={tagError}
        className={cn("input", tagError && "input-error")}
        value={tagName}
        onChange={handleChangeValue}
      />
      <button type="submit" id="modal-submit-btn" className="hidden" />
    </form>
  );
};

export default TagsHomeEditing;
