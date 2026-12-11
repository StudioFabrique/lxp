import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { sizedUrlSchema, type SizedUrlValues } from "../editor-link.schema";

export type UrlEditorSize = SizedUrlValues["size"];

export type UseUrlEditorStateProps = {
  initialUrl?: string;
  initialSize?: UrlEditorSize;
  onSetLink: (url: string, size?: UrlEditorSize) => void;
};

export const useUrlEditorState = ({
  initialUrl,
  initialSize = "medium",
  onSetLink,
}: UseUrlEditorStateProps) => {
  const form = useForm({
    resolver: zodResolver(sizedUrlSchema),
    defaultValues: { url: initialUrl ?? "", size: initialSize },
  });
  const url = useWatch({ control: form.control, name: "url" });
  const size = useWatch({ control: form.control, name: "size" });

  return {
    register: form.register,
    size,
    setSize: (next: UrlEditorSize) => form.setValue("size", next),
    handleSubmit: form.handleSubmit((values) =>
      onSetLink(values.url, values.size),
    ),
    isValidUrl: sizedUrlSchema.shape.url.safeParse(url).success,
  };
};
