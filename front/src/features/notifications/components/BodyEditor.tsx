import { useEffect, useImperativeHandle, useMemo, type Ref } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { cn } from "../../../utils/cn";
import { EnterAsLineBreak, VariableChip } from "../editor/variable-chip";
import { docToText, textToDoc } from "../editor/variable-text";
import type { NotificationVariable } from "../notification-variables";

export type BodyEditorHandle = {
  insertVariable: (name: NotificationVariable) => void;
  focus: () => void;
};

type Props = {
  id: string;
  /** Élément qui nomme le champ (un `<label htmlFor>` ne vise pas un champ éditable). */
  labelId: string;
  /** Texte brut du message, variables écrites `{{nom}}`. */
  value: string;
  onChange: (value: string) => void;
  onFocus?: () => void;
  onBlur?: () => void;
  variables: readonly NotificationVariable[];
  multipleRecipients?: boolean;
  invalid?: boolean;
  describedBy?: string;
  className?: string;
  ref?: Ref<BodyEditorHandle>;
};

/** Champ de message : un texte brut où chaque `{{variable}}` s'affiche comme une pastille. */
const BodyEditor = ({
  id,
  labelId,
  value,
  onChange,
  onFocus,
  onBlur,
  variables,
  multipleRecipients = false,
  invalid = false,
  describedBy,
  className,
  ref,
}: Props) => {
  const editorAttributes = useMemo(
    () => ({
      id,
      role: "textbox",
      "aria-multiline": "true",
      "aria-labelledby": labelId,
      "aria-invalid": String(invalid),
      "aria-describedby": describedBy ?? "",
      class: "min-h-full whitespace-pre-wrap break-words px-4 py-2 outline-none focus-visible:outline-none!",
    }),
    [id, labelId, invalid, describedBy],
  );

  const editor = useEditor(
    {
      extensions: [
        // Texte brut : seuls le paragraphe, le retour à la ligne et l'historique sont conservés.
        StarterKit.configure({
          blockquote: false,
          bold: false,
          bulletList: false,
          code: false,
          codeBlock: false,
          dropcursor: false,
          heading: false,
          horizontalRule: false,
          italic: false,
          link: false,
          listItem: false,
          listKeymap: false,
          orderedList: false,
          strike: false,
          trailingNode: false,
          underline: false,
        }),
        VariableChip.configure({ multipleRecipients, available: variables }),
        EnterAsLineBreak,
      ],
      content: textToDoc(value),
      editorProps: { attributes: editorAttributes },
      onUpdate: ({ editor: current }) => onChange(docToText(current.getJSON())),
      onFocus,
      onBlur,
    },
    // Les pastilles sont dessinées à la création : on recrée l'éditeur si leurs libellés ou leur disponibilité changent.
    [multipleRecipients, variables.join(",")],
  );

  // L'état d'erreur change sans recréer l'éditeur, pour ne pas perdre le curseur pendant la saisie.
  useEffect(() => {
    editor?.setOptions({ editorProps: { attributes: editorAttributes } });
  }, [editor, editorAttributes]);

  useImperativeHandle(
    ref,
    () => ({
      insertVariable: (name) => {
        editor?.chain().focus().insertContent({ type: "variable", attrs: { name } }).run();
      },
      focus: () => {
        editor?.commands.focus();
      },
    }),
    [editor],
  );

  // Une valeur modifiée hors de l'éditeur (modèle appliqué, réinitialisation) remplace son contenu.
  useEffect(() => {
    if (!editor || docToText(editor.getJSON()) === value) return;
    editor.commands.setContent(textToDoc(value), { emitUpdate: false });
  }, [editor, value]);

  return (
    <div
      className={cn(
        "textarea textarea-bordered block focus-within:border-primary focus-within:outline-none min-h-48 w-full flex-1 cursor-text overflow-y-auto p-0",
        invalid && "textarea-error",
        className,
      )}
      onClick={(event) => {
        if (event.target === event.currentTarget) editor?.commands.focus("end");
      }}
    >
      <EditorContent editor={editor} className="min-h-full" />
    </div>
  );
};

export default BodyEditor;
