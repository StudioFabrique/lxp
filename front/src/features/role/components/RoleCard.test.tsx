import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import type { RoleCounts } from "../api/role.api";
import RoleCard from "./RoleCard";

vi.mock("../../../components/guards/PermissionGuard", () => ({
  default: ({ children }: { children: React.ReactNode }) => children,
}));

vi.mock("../../../components/UI/cursor-glow-card", () => ({
  default: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
}));

vi.mock("../../../rbac/AbilityProvider", async () => {
  const { createContext } = await import("react");
  return { AbilityContext: createContext({ can: () => true }) };
});

const role: RoleCounts = {
  _id: "role-id",
  role: "editor",
  label: "Éditeur",
  rank: 2,
  model: "équipe pédagogique",
  protection: 0,
  userCount: 37,
  countRead: 12,
  countWrite: 8,
  countUpdate: 6,
  countDelete: 2,
};

const renderCard = (overrides: Partial<RoleCounts> = {}) =>
  renderToStaticMarkup(
    <RoleCard
      role={{ ...role, ...overrides }}
      onOpenCapabilities={vi.fn()}
      onEdit={vi.fn()}
      onReset={vi.fn()}
      onDuplicate={vi.fn()}
      onDelete={vi.fn()}
      onViewUsers={vi.fn()}
    />,
  );

describe("RoleCard", () => {
  it("affiche le titre complet et son icône à côté des actions", () => {
    const container = document.createElement("div");
    container.innerHTML = renderCard({ label: "Équipe pédagogique" });
    const title = container.querySelector("h4");
    expect(title?.textContent).toBe("Équipe pédagogique");
    expect(title?.classList.contains("truncate")).toBe(false);
    expect(title?.parentElement?.classList.contains("row-start-2")).toBe(false);
    expect(title?.parentElement?.classList.contains("mt-2")).toBe(false);
    expect(title?.previousElementSibling?.querySelector("svg")?.classList.contains("lucide-users-round")).toBe(true);
    const actions = container.querySelector('button[aria-label="Dupliquer le rôle Équipe pédagogique"]')?.parentElement?.parentElement;
    expect(actions?.parentElement?.classList.contains("flex")).toBe(true);
    expect(actions?.parentElement?.classList.contains("justify-between")).toBe(true);
  });

  it("ouvre les droits du rôle sans détailler les actions techniques", () => {
    const markup = renderCard();

    expect(markup).toContain("Gérer les droits du rôle Éditeur");
    expect(markup).not.toContain("Lecture");
    expect(markup).not.toContain("Écriture");
    expect(markup).not.toContain("Modification");
    expect(markup).not.toContain("Suppression");
  });

  it("conserve les actions autorisées mais masque la suppression d'un rôle protégé", () => {
    const markup = renderCard({ protection: 2 });

    expect(markup).toContain("Modifier les détails du rôle Éditeur");
    expect(markup).toContain("Réinitialiser les permissions du rôle Éditeur");
    expect(markup).toContain("Dupliquer le rôle Éditeur");
    expect(markup).not.toContain("Supprimer le rôle Éditeur");
    expect(markup).toContain('data-tip="Rôle protégé"');
  });

  it("affiche le nombre d'utilisateurs associés au rôle", () => {
    const markup = renderCard();

    expect(markup).toContain("Utilisateurs associés");
    expect(markup).toContain(">37</span>");
    expect(markup).toContain(
      "Voir les utilisateurs associés au rôle Éditeur : 37",
    );
  });
});
