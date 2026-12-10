import { act } from "react";
import { createRoot } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import type { ModuleData } from "../../../interfaces/new-module";
import ModuleCard from "./ModuleCard";
import ModuleGrid from "./ModuleGrid";

vi.mock("../../../../../components/guards/PermissionGuard", () => ({
  default: ({ children }: { children: React.ReactNode }) => children,
}));

vi.mock("../../../../../components/UI/cursor-glow-card", () => ({
  default: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
}));

const module: ModuleData = {
  id: 1,
  title: "Module illustré",
  description: "Description",
  duration: 2,
  thumb: "data:image/png;base64,module-image",
  contacts: [
    {
      id: 3,
      idMdb: "contact-3",
      firstname: "Ada",
      lastname: "Lovelace",
      role: "Formateur",
    },
  ],
  skills: [
    {
      id: 5,
      description: "Compétence avec badge",
      badge: "data:image/png;base64,skill-badge",
    },
    { id: 6, description: "Compétence sans badge" },
  ],
};

describe("ModuleGrid", () => {
  it("attend la réponse avant d'afficher l'état vide", () => {
    const renderEmptyGrid = (isLoading: boolean) =>
      renderToStaticMarkup(
        <ModuleGrid
          modules={[]}
          isLoading={isLoading}
          parcoursContacts={[]}
          parcoursSkills={[]}
          isAssigningContacts={false}
          isAssigningSkills={false}
          removingContact={null}
          removingSkill={null}
          emptyMessage="Aucun module trouvé"
          onUpdate={vi.fn()}
          onDelete={vi.fn()}
          onAssignContacts={vi.fn()}
          onAssignSkills={vi.fn()}
          onRemoveContact={vi.fn()}
          onRemoveSkill={vi.fn()}
        />,
      );

    const loadingMarkup = renderEmptyGrid(true);
    expect(loadingMarkup).toContain(
      'aria-label="Chargement des modules associés"',
    );
    expect(
      loadingMarkup.match(/skeleton h-24 w-full rounded-none/g),
    ).toHaveLength(3);
    expect(loadingMarkup).not.toContain("Aucun module trouvé");
    expect(renderEmptyGrid(false)).toContain("Aucun module trouvé");
  });

  it("affiche l'image, les actions en pied de liste et toutes les compétences", () => {
    const markup = renderToStaticMarkup(
      <ModuleGrid
        modules={[module]}
        parcoursContacts={module.contacts}
        parcoursSkills={module.skills}
        isAssigningContacts={false}
        isAssigningSkills={false}
        removingContact={null}
        removingSkill={null}
        highlightedModuleId={module.id}
        emptyMessage="Aucun module"
        onUpdate={vi.fn()}
        onDelete={vi.fn()}
        onAssignContacts={vi.fn()}
        onAssignSkills={vi.fn()}
        onRemoveContact={vi.fn()}
        onRemoveSkill={vi.fn()}
      />,
    );

    expect(markup).toContain("module-image");
    expect(markup).toContain("Affecter des membres « Équipe pédagogique »");
    expect(markup).toContain("Ajouter des compétences");
    expect(markup).toContain('data-tip="Compétence avec badge"');
    expect(markup).toContain('data-tip="Compétence sans badge"');
    expect(markup).toContain("skill-badge");
    expect(markup).toContain('id="parcours-module-1"');
    expect(markup).toContain('data-highlighted="true"');
    expect(markup).toContain("min-h-40");
    expect(markup).toContain("py-2");
    // Les membres s'affichent en avatars (initiales sans photo), nom complet au survol.
    expect(markup).toContain('data-tip="Ada Lovelace"');
    expect(markup).toContain(">AL</p>");
    expect(markup).toContain(
      "Retirer le membre « Équipe pédagogique » Ada Lovelace du module Module illustré",
    );
    expect(markup).toContain(
      "Retirer la compétence Compétence avec badge du module Module illustré",
    );
    // La croix de retrait n'apparaît qu'au survol de son élément.
    expect(markup).toContain("group/item");
    expect(markup).toContain("group-hover/item:opacity-100");

    const contactPosition = markup.indexOf("Ada Lovelace");
    const contactButtonPosition = markup.indexOf(
      "Affecter des membres « Équipe pédagogique »",
    );
    const skillPosition = markup.indexOf("Compétence sans badge");
    const skillButtonPosition = markup.indexOf(
      'data-tip="Ajouter des compétences"',
    );

    // Chaque bloc a son bouton « + » à la suite de ses éléments.
    expect(markup.indexOf("Équipe pédagogique affectée")).toBeLessThan(
      contactPosition,
    );
    expect(contactButtonPosition).toBeGreaterThan(contactPosition);
    expect(contactButtonPosition).toBeLessThan(skillPosition);
    expect(skillButtonPosition).toBeGreaterThan(skillPosition);
  });

  it("propose d'affecter l'équipe sous son libellé quand le module n'a personne", () => {
    const markup = renderToStaticMarkup(
      <ModuleCard
        module={{ ...module, contacts: [] }}
        onAssignContacts={vi.fn()}
      />,
    );

    // L'infobulle « Incomplet » le signale toujours : seul le message de liste vide disparaît.
    expect(markup).not.toContain("Aucun membre affecté");
    expect(markup.indexOf("Affecter des membres</button>")).toBeGreaterThan(
      markup.indexOf("Équipe pédagogique affectée"),
    );
  });

  it("propose un bouton pleine largeur sous « Compétences » quand le module n'en a pas", () => {
    const markup = renderToStaticMarkup(
      <ModuleCard
        module={{ ...module, skills: [] }}
        onAssignSkills={vi.fn()}
      />,
    );

    expect(markup).not.toContain('data-tip="Ajouter des compétences"');
    expect(markup.indexOf("Ajouter des compétences</button>")).toBeGreaterThan(
      markup.indexOf("Compétences</p>"),
    );
  });

  it("permet de réutiliser la carte avec les affectations en lecture seule", () => {
    const markup = renderToStaticMarkup(<ModuleCard module={module} />);

    expect(markup).toContain("Ada Lovelace");
    expect(markup).toContain('data-tip="Compétence avec badge"');
    expect(markup).not.toContain("Affecter des membres « Équipe pédagogique »");
    expect(markup).not.toContain("Ajouter des compétences");
    expect(markup).not.toContain("Retirer le membre « Équipe pédagogique »");
    expect(markup).not.toContain("Retirer la compétence");
  });

  it("identifie les modules incomplets dans les modules associés", () => {
    const markup = renderToStaticMarkup(
      <ModuleGrid
        modules={[module, { ...module, id: 2, contacts: [] }]}
        parcoursContacts={module.contacts}
        parcoursSkills={module.skills}
        isAssigningContacts={false}
        isAssigningSkills={false}
        removingContact={null}
        removingSkill={null}
        emptyMessage="Aucun module"
        onUpdate={vi.fn()}
        onDelete={vi.fn()}
        onAssignContacts={vi.fn()}
        onAssignSkills={vi.fn()}
        onRemoveContact={vi.fn()}
        onRemoveSkill={vi.fn()}
      />,
    );

    expect(markup.match(/>Incomplet</g)).toHaveLength(1);
  });

  it("retire une ressource ou une compétence depuis leurs actions dédiées", async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    const onRemoveContact = vi.fn(async () => true);
    const onRemoveSkill = vi.fn(async () => true);

    await act(async () => {
      root.render(
        <ModuleGrid
          modules={[module]}
          parcoursContacts={module.contacts}
          parcoursSkills={module.skills}
          isAssigningContacts={false}
          isAssigningSkills={false}
          removingContact={null}
          removingSkill={null}
          emptyMessage="Aucun module"
          onUpdate={vi.fn()}
          onDelete={vi.fn()}
          onAssignContacts={vi.fn()}
          onAssignSkills={vi.fn()}
          onRemoveContact={onRemoveContact}
          onRemoveSkill={onRemoveSkill}
        />,
      );
    });

    const removeContactButton = container.querySelector<HTMLButtonElement>(
      `[aria-label="Retirer le membre « Équipe pédagogique » Ada Lovelace du module Module illustré"]`,
    );
    const removeSkillButton = container.querySelector<HTMLButtonElement>(
      '[aria-label="Retirer la compétence Compétence avec badge du module Module illustré"]',
    );

    const confirm = () =>
      act(async () => {
        Array.from(document.querySelectorAll("button"))
          .find((button) => button.textContent === "Retirer")
          ?.click();
      });

    await act(async () => removeContactButton?.click());
    await confirm();
    await act(async () => removeSkillButton?.click());
    await confirm();

    expect(onRemoveContact).toHaveBeenCalledWith(1, 3);
    expect(onRemoveSkill).toHaveBeenCalledWith(1, 5);

    await act(async () => root.unmount());
    container.remove();
  });
});
