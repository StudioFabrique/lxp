import { describe, expect, it } from "vitest";
import { countVariableUses, notificationVariables, variableLabel } from "./notification-variables";

const label = (name: string, multiple: boolean) =>
  variableLabel(notificationVariables.find((variable) => variable.name === name)!, multiple);

describe("variableLabel", () => {
  it("met au pluriel les variables par destinataire quand il y en a plusieurs", () => {
    expect(label("prenom", false)).toBe("Prénom du destinataire");
    expect(label("prenom", true)).toBe("Prénoms des destinataires");
    expect(label("nom", false)).toBe("Nom du destinataire");
    expect(label("nom", true)).toBe("Noms des destinataires");
  });

  it("laisse inchangées les variables qui ne dépendent pas du destinataire", () => {
    for (const name of ["expediteur", "organisation", "groupe", "parcours", "formation"]) {
      expect(label(name, true)).toBe(label(name, false));
    }
  });
});

describe("countVariableUses", () => {
  it("compte les occurrences dans tous les textes, espaces internes tolérés", () => {
    const texts = ["Bonjour {{prenom}}", "{{ prenom }} et {{prenom}}, de {{organisation}}"];
    expect(countVariableUses(texts, "prenom")).toBe(3);
    expect(countVariableUses(texts, "organisation")).toBe(1);
    expect(countVariableUses(texts, "nom")).toBe(0);
  });
});
