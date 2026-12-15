import type { JSONContent } from "@tiptap/core";
import { allVariables, formatVariable } from "../notification-variables";

const VARIABLE_PATTERN = /\{\{\s*([^{}]*?)\s*\}\}/g;

const isKnownVariable = (name: string) =>
  allVariables.some((variable) => variable === name);

/** Texte brut du message (`{{prenom}}`, retours à la ligne) vers le document de l'éditeur : les variables connues deviennent des pastilles. */
export function textToDoc(text: string): JSONContent {
  const content: JSONContent[] = [];
  text.split("\n").forEach((line, index) => {
    if (index > 0) content.push({ type: "hardBreak" });
    let cursor = 0;
    for (const match of line.matchAll(VARIABLE_PATTERN)) {
      // Un nom inconnu reste du texte : la validation le signale à l'utilisateur.
      if (!isKnownVariable(match[1])) continue;
      if (match.index > cursor) {
        content.push({ type: "text", text: line.slice(cursor, match.index) });
      }
      content.push({ type: "variable", attrs: { name: match[1] } });
      cursor = match.index + match[0].length;
    }
    if (cursor < line.length) {
      content.push({ type: "text", text: line.slice(cursor) });
    }
  });
  return { type: "doc", content: [{ type: "paragraph", content }] };
}

const nodeToText = (node: JSONContent): string => {
  if (node.type === "variable") return formatVariable(String(node.attrs?.name ?? ""));
  if (node.type === "hardBreak") return "\n";
  if (node.type === "text") return node.text ?? "";
  return (node.content ?? []).map(nodeToText).join("");
};

/** Document de l'éditeur vers le texte brut enregistré ; un collage multi-paragraphes devient des lignes. */
export const docToText = (doc: JSONContent): string =>
  (doc.content ?? []).map(nodeToText).join("\n");
