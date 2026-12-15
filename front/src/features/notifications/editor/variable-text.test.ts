import { describe, expect, it } from "vitest";
import { docToText, textToDoc } from "./variable-text";

describe("variable-text", () => {
  it("transforme les variables connues en pastilles et conserve le texte", () => {
    const doc = textToDoc("Bonjour {{ prenom }}, bienvenue");
    expect(doc.content?.[0].content).toEqual([
      { type: "text", text: "Bonjour " },
      { type: "variable", attrs: { name: "prenom" } },
      { type: "text", text: ", bienvenue" },
    ]);
  });

  it("laisse une variable inconnue en texte pour que la validation la signale", () => {
    const doc = textToDoc("{{inconnue}}");
    expect(doc.content?.[0].content).toEqual([{ type: "text", text: "{{inconnue}}" }]);
  });

  it("fait l'aller-retour avec les retours à la ligne", () => {
    const text = "Bonjour {{prenom}}\n\n{{expediteur}}";
    expect(docToText(textToDoc(text))).toBe(text);
    expect(docToText(textToDoc(""))).toBe("");
  });
});
