import { useEffect, useImperativeHandle, useMemo, type Ref } from "react";
import type { JSONContent } from "@tiptap/core";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { cn } from "../../../utils/cn";
import { EnterAsLineBreak, EnterIgnored, VariableChip } from "../editor/variable-chip";
import { docToText, textToDoc } from "../editor/variable-text";
import type { NotificationVariable } from "../notification-variables";

const readText = (doc: JSONContent, singleLine: boolean) => {
  const text = docToText(doc);
  return singleLine ? text.replace(/\n/g, " ") : text;
};

export type VariableTextEditorHandle = {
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
  /** Une seule ligne, comme un champ « Objet » : Entrée ne fait rien et les retours à la ligne collés deviennent des espaces. */
  singleLine?: boolean;
  invalid?: boolean;
  describedBy?: string;
  className?: string;
  ref?: Ref<VariableTextEditorHandle>;
};

/** Champ de texte brut (objet ou message) où chaque `{{variable}}` s'affiche comme une pastille. */
const VariableTextEditor = ({
  id,
  labelId,
  value,
  onChange,
  onFocus,
  onBlur,
  variables,
  multipleRecipients = false,
  singleLine = false,
  invalid = false,
  describedBy,
  className,
  ref,
}: Props) => {
  const editorAttributes = useMemo(
    () => ({
      id,
      role: "textbox",
      "aria-multiline": String(!singleLine),
      "aria-labelledby": labelId,
      "aria-invalid": String(invalid),
      "aria-describedby": describedBy ?? "",
      class: cn(
        "outline-none focus-visible:outline-none!",
        singleLine
          ? "overflow-x-auto whitespace-nowrap px-4 py-2"
          : "min-h-full whitespace-pre-wrap break-words px-4 py-2",
      ),
    }),
    [id, labelId, invalid, describedBy, singleLine],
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
        singleLine ? EnterIgnored : EnterAsLineBreak,
      ],
      content: textToDoc(value),
      editorProps: { attributes: editorAttributes },
      onUpdate: ({ editor: current }) => onChange(readText(current.getJSON(), singleLine)),
      onFocus,
      onBlur,
    },
    // Les pastilles sont dessinées à la création : on recrée l'éditeur si leurs libellés ou leur disponibilité changent.
    [multipleRecipients, variables.join(","), singleLine],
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
    if (!editor || readText(editor.getJSON(), singleLine) === value) return;
    editor.commands.setContent(textToDoc(value), { emitUpdate: false });
  }, [editor, value, singleLine]);

  return (
    <div
      className={cn(
        "focus-within:border-primary focus-within:outline-none w-full cursor-text p-0",
        singleLine
          ? "input input-bordered flex items-center overflow-hidden"
          : "textarea textarea-bordered block min-h-48 flex-1 overflow-y-auto",
        invalid && (singleLine ? "input-error" : "textarea-error"),
        className,
      )}
      onClick={(event) => {
        if (event.target === event.currentTarget) editor?.commands.focus("end");
      }}
    >
      <EditorContent
        editor={editor}
        className={cn(singleLine ? "min-w-0 flex-1" : "min-h-full")}
      />
    </div>
  );
};

export default VariableTextEditor;
