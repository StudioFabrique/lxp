import { Editor } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import { describe, expect, it } from "vitest";
import { VariableChip } from "./variable-chip";
import { docToText } from "./variable-text";

/** Tape le texte caractère par caractère, comme le ferait le clavier. */
const typeText = (editor: Editor, text: string) => {
  for (const char of text) {
    const { from, to } = editor.state.selection;
    const handled = editor.view.someProp("handleTextInput", (handle) =>
      handle(editor.view, from, to, char, () => editor.state.tr.insertText(char, from, to)),
    );
    if (!handled) editor.view.dispatch(editor.state.tr.insertText(char, from, to));
  }
};

const createEditor = () =>
  new Editor({ extensions: [StarterKit, VariableChip], content: "<p></p>" });

describe("VariableChip", () => {
  it("transforme une variable connue saisie en pastille", () => {
    const editor = createEditor();
    typeText(editor, "Bonjour {{prenom}}");
    expect(editor.getJSON().content?.[0].content).toEqual([
      { type: "text", text: "Bonjour " },
      { type: "variable", attrs: { name: "prenom" } },
    ]);
  });

  it("laisse en texte une valeur quelconque saisie entre accolades", () => {
    const editor = createEditor();
    typeText(editor, "{{nimportequoi}} {{}}");
    expect(docToText(editor.getJSON())).toBe("{{nimportequoi}} {{}}");
    expect(JSON.stringify(editor.getJSON())).not.toContain('"variable"');
  });
});
