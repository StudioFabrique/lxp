import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import type { DropoutStudent } from "../api/dashboardIA.api";
import StudentAnalysisCard from "./StudentAnalysisCard";

const student: DropoutStudent = {
  userId: "abc",
  name: "malo parcours",
  critical: true,
  effectiveLevel: 3,
  indicators: {
    pass_rate: 0.94,
    monthly_connection_days: 0,
    days_since_last_activity: 19,
  },
  coverage: { available: 11, total: 11 },
};

const render = (alerts: { canManage?: boolean; disabled?: boolean }) =>
  renderToStaticMarkup(
    <MemoryRouter>
      <StudentAnalysisCard
        student={student}
        canManage
        disabled={false}
        pending={false}
        onToggle={() => undefined}
        {...alerts}
      />
    </MemoryRouter>,
  );

describe("StudentAnalysisCard", () => {
  it("rend la carte cliquable et affiche les jauges", () => {
    const markup = render({});

    expect(markup).toContain('href="/admin/user/data/abc"');
    expect(markup.match(/role="progressbar"/g)).toHaveLength(4);
    expect(markup).not.toContain("Aucun élément associé");
    expect(markup).toContain("lucide-arrow-up-right");
  });

  it("propose l'action inverse de l'état de l'alerte", () => {
    expect(render({})).toContain("Désactiver les alertes de Malo Parcours");
    expect(render({ disabled: true })).toContain(
      "Activer les alertes de Malo Parcours",
    );
  });

  it("n'offre pas l'action sans droit de gestion des alertes", () => {
    expect(render({ canManage: false })).not.toContain("les alertes de");
  });
});
