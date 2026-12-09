import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import StudentIdentity from "./StudentIdentity";
import type User from "../../../../utils/interfaces/user";

const student = {
  _id: "1",
  email: "test1@test.fr",
  firstname: "Test",
  lastname: "Dupont",
  isActive: true,
} as unknown as User;

describe("StudentIdentity", () => {
  it("affiche le nom complet, le statut et les coordonnées", () => {
    const markup = renderToStaticMarkup(<StudentIdentity student={student} parcoursTitle="Promo 2026" imageUrl="/images/parcours-default.webp" />);
    expect(markup).toContain("Test Dupont");
    expect(markup).not.toContain("Actif");
    expect(markup).not.toContain("Inactif");
    expect(markup).toContain("test1@test.fr");
    expect(markup).toContain("Non renseigné");
    expect(markup).toContain("Promo 2026");
    expect(markup).toContain("/images/parcours-default.webp");
  });

  it("signale l'absence de parcours et un apprenant inactif", () => {
    const markup = renderToStaticMarkup(
      <StudentIdentity student={{ ...student, isActive: false }} parcoursTitle={null} imageUrl="/images/parcours-default.webp" />,
    );
    expect(markup).toContain("Inactif");
    expect(markup).toContain("Aucun parcours");
  });
});
