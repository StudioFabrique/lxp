import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import { AuthContext } from "../../../store/AuthProvider";
import type User from "../../../utils/interfaces/user";
import type { FormationParcoursSummary } from "../interfaces/parcours-summary";
import LastParcours from "./last-parcours";

const formation: FormationParcoursSummary = {
  id: 1,
  title: "Formation test",
  level: "5",
  parcours: [
    {
      id: 11,
      title: "Parcours test",
      startDate: null,
      endDate: null,
      isPublished: false,
      thumb: null,
    },
  ],
};

const renderDashboardList = (
  rank: number,
  formations: FormationParcoursSummary[] = [formation],
) => {
  const auth = {
    user: { roles: [{ rank }] } as User,
  } as React.ContextType<typeof AuthContext>;

  return renderToStaticMarkup(
    <QueryClientProvider client={new QueryClient()}>
      <AuthContext.Provider value={auth}>
        <MemoryRouter>
          <LastParcours parcours={formations} isLoading={false} />
        </MemoryRouter>
      </AuthContext.Provider>
    </QueryClientProvider>,
  );
};

describe("LastParcours", () => {
  it("ne propose pas de création au formateur sans parcours affecté", () => {
    const auth = {
      user: { roles: [{ rank: 2 }] } as User,
    } as React.ContextType<typeof AuthContext>;
    const markup = renderToStaticMarkup(
      <QueryClientProvider client={new QueryClient()}>
        <AuthContext.Provider value={auth}>
          <MemoryRouter>
            <LastParcours parcours={[]} isLoading={false} />
          </MemoryRouter>
        </AuthContext.Provider>
      </QueryClientProvider>,
    );

    expect(markup).not.toContain("Derniers parcours ajoutés");
    expect(markup).not.toContain("Créer un parcours");
    expect(markup).not.toContain("Créer une formation");
  });

  it("affiche le parcours unique du formateur sur toute la largeur", () => {
    const markup = renderDashboardList(2);

    expect(markup).toContain("grid-cols-1");
    expect(markup).not.toContain("xl:grid-cols-3");
    expect(markup).not.toContain("min-h-52");
  });

  it("conserve la pleine largeur quand plusieurs parcours appartiennent à une seule formation", () => {
    const formationWithTwoParcours: FormationParcoursSummary = {
      ...formation,
      parcours: [
        ...formation.parcours,
        {
          ...formation.parcours[0],
          id: 12,
          title: "Deuxième parcours",
        },
      ],
    };
    const markup = renderDashboardList(2, [formationWithTwoParcours]);

    expect(markup).toContain("grid-cols-1");
    expect(markup).not.toContain("xl:grid-cols-3");
    expect(markup).not.toContain("min-h-52");
  });

  it("affiche les formations du formateur sous forme de cartes lorsqu'il en a plusieurs", () => {
    const secondFormation: FormationParcoursSummary = {
      ...formation,
      id: 2,
      title: "Deuxième formation",
    };
    const markup = renderDashboardList(2, [formation, secondFormation]);

    expect(markup).toContain("lg:grid-cols-2");
    expect(markup).not.toContain("xl:grid-cols-3");
    expect(markup).toContain("min-h-52");
  });

  it("conserve la grille du dashboard administrateur", () => {
    const markup = renderDashboardList(1);

    expect(markup).toContain("xl:grid-cols-3");
    expect(markup).toContain("min-h-52");
    expect(markup).not.toContain("Actions pour le parcours Parcours test");
    expect(markup).toContain("Prévisualiser le parcours Parcours test");
    expect(markup).not.toContain("Modifier la formation Formation test");
  });

  it("compte les formations absentes du tableau de bord", () => {
    const formations = Array.from({ length: 7 }, (_, index) => ({
      ...formation,
      id: index + 1,
    }));
    const markup = renderDashboardList(1, formations);

    expect(markup).toContain("Voir toutes les formations");
    expect(markup).toContain("(+2)");
  });
});
