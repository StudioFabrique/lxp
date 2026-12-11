import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { editorLinkSchema } from "../../editor-link.schema";
import { Surface } from "../ui/Surface";
import { Icon } from "../ui/Icon";
import { Button } from "../ui/Button";
import { Toggle } from "../ui/Toggle";
import { TIPTAP_MENU_BAR_COLORS } from "../Menubar/MenuBarConfig";
import { cn } from "../../../../utils/cn";

export type LinkEditorPanelProps = {
  initialUrl?: string;
  initialOpenInNewTab?: boolean;
  onSetLink: (url: string, openInNewTab?: boolean) => void;
};

const useLinkEditorState = ({
  initialUrl,
  initialOpenInNewTab,
  onSetLink,
}: LinkEditorPanelProps) => {
  const form = useForm({
    resolver: zodResolver(editorLinkSchema),
    defaultValues: {
      url: initialUrl ?? "",
      openInNewTab: initialOpenInNewTab ?? false,
    },
  });
  const url = useWatch({ control: form.control, name: "url" });
  const openInNewTab = useWatch({
    control: form.control,
    name: "openInNewTab",
  });

  return {
    register: form.register,
    openInNewTab,
    setOpenInNewTab: (next: boolean) => form.setValue("openInNewTab", next),
    handleSubmit: form.handleSubmit((values) =>
      onSetLink(values.url, values.openInNewTab),
    ),
    isValidUrl: editorLinkSchema.shape.url.safeParse(url).success,
  };
};

export const LinkEditorPanel = ({
  onSetLink,
  initialOpenInNewTab,
  initialUrl,
}: LinkEditorPanelProps) => {
  const state = useLinkEditorState({
    onSetLink,
    initialOpenInNewTab,
    initialUrl,
  });

  return (
    <Surface
      className={cn("flex flex-col p-2", TIPTAP_MENU_BAR_COLORS.background, TIPTAP_MENU_BAR_COLORS.text)}
    >
      <form onSubmit={state.handleSubmit} className="flex items-center gap-2">
        <label className="flex items-center gap-2 p-2 rounded-lg bg-base-200/80 cursor-text">
          <Icon name="Link" className="flex-none" />
          <input
            type="url"
            className="flex-1 bg-transparent outline-none w-44"
            placeholder="URL du lien"
            aria-label="URL du lien"
            {...state.register("url")}
          />
        </label>
        <Button
          variant="primary"
          buttonSize="small"
          type="submit"
          disabled={!state.isValidUrl}
        >
          Insérer le lien
        </Button>
      </form>
      <div className="mt-3">
        <label className="flex items-center justify-start gap-2 text-sm font-semibold cursor-pointer select-none">
          Ouvrir dans un nouvel onglet
          <Toggle
            active={state.openInNewTab}
            onChange={state.setOpenInNewTab}
          />
        </label>
      </div>
    </Surface>
  );
};
