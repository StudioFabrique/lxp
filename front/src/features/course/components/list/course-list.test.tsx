import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { describe, expect, it, vi } from "vitest";

import CourseList from "./course-list";
import type CustomCourse from "./interfaces/custom-course";

vi.mock("../../../../components/guards/PermissionGuard", () => ({
  default: ({ children }: { children: React.ReactNode }) => children,
}));

vi.mock("@radix-ui/react-dropdown-menu", () => ({
  Root: ({ children }: { children: React.ReactNode }) => children,
  Trigger: ({ children }: { children: React.ReactNode }) => children,
  Portal: ({ children }: { children: React.ReactNode }) => children,
  Content: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  Item: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

vi.mock("../../../../components/UI/cursor-glow-card", () => ({
  default: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
}));

vi.mock("./course-header", () => ({
  default: () => <h1>Liste des cours</h1>,
}));

const course: CustomCourse = {
  id: 1,
  moduleId: 2,
  author: "Autrice",
  title: "Cours principal",
  module: "Module associé",
  parcours: "Parcours associé",
  updatedAt: "2026-09-02T00:00:00.000Z",
  isPublished: true,
  visibility: true,
  lessons: [
    { id: 4, title: "Première leçon", order: 0, visibility: true },
    { id: 5, title: "Deuxième leçon", order: 1, visibility: false },
  ],
};

const courseWithFourLessons: CustomCourse = {
  ...course,
  lessons: [
    ...course.lessons,
    { id: 6, title: "Troisième leçon", order: 2, visibility: true },
    { id: 7, title: "Quatrième leçon", order: 3, visibility: true },
  ],
};

const invisibleCourse: CustomCourse = {
  ...course,
  id: 2,
  title: "Cours masqué",
  visibility: false,
};

const unpublishedCourse: CustomCourse = {
  ...course,
  id: 3,
  title: "Cours en préparation",
  isPublished: false,
};

describe("CourseList", () => {
  it("propose les filtres parcours au-dessus de la recherche multicritère", () => {
    const markup = renderToStaticMarkup(
      <MemoryRouter>
        <CourseList
          coursesList={[
            course,
            { ...course, id: 2, parcours: "Autre parcours" },
          ]}
          onRefreshCourses={vi.fn()}
        />
      </MemoryRouter>,
    );

    expect(markup).toContain('placeholder="Rechercher un cours..."');
    expect(markup).toContain('aria-label="Filtres par parcours"');
    expect(markup.indexOf('aria-label="Filtres par parcours"')).toBeLessThan(
      markup.indexOf("Rechercher un cours..."),
    );
  });

  it("affiche chaque cours avec ses leçons en sous-éléments", () => {
    const markup = renderToStaticMarkup(
      <MemoryRouter>
        <CourseList coursesList={[course]} onRefreshCourses={vi.fn()} />
      </MemoryRouter>,
    );

    expect(markup).toContain("Cours principal");
    expect(markup).toContain("Première leçon");
    expect(markup).toContain("Deuxième leçon");
    expect(markup).toContain("/admin/parcours/module/2");
    expect(markup).toContain("Cours : 1");
    expect(markup).toContain("bg-primary text-primary-content");
  });

  it("affiche les cours dans la grille de cartes de l'admin", () => {
    const markup = renderToStaticMarkup(
      <MemoryRouter>
        <CourseList coursesList={[course]} onRefreshCourses={vi.fn()} />
      </MemoryRouter>,
    );

    expect(markup).toContain("lg:grid-cols-2");
    expect(markup).toContain("xl:grid-cols-3");
    expect(markup).toContain("min-h-52");
  });

  it("trie les cours par nom", () => {
    const courseZ = { ...course, id: 8, title: "Zoologie" };
    const courseA = { ...course, id: 9, title: "Algorithmique" };
    const markup = renderToStaticMarkup(
      <MemoryRouter>
        <CourseList
          coursesList={[courseZ, courseA]}
          onRefreshCourses={vi.fn()}
        />
      </MemoryRouter>,
    );

    expect(markup.indexOf("Algorithmique")).toBeLessThan(
      markup.indexOf("Zoologie"),
    );
  });

  it("affiche au maximum deux leçons dans une carte", () => {
    const markup = renderToStaticMarkup(
      <MemoryRouter>
        <CourseList
          coursesList={[courseWithFourLessons]}
          onRefreshCourses={vi.fn()}
        />
      </MemoryRouter>,
    );

    expect(markup).toContain("Deuxième leçon");
    expect(markup).not.toContain("Troisième leçon");
    expect(markup).not.toContain("Quatrième leçon");
    expect(markup).toContain("Afficher plus de leçons (2)");
  });

  it("signale un cours invisible avec une icône discrète", () => {
    const markup = renderToStaticMarkup(
      <MemoryRouter>
        <CourseList
          coursesList={[invisibleCourse]}
          onRefreshCourses={vi.fn()}
        />
      </MemoryRouter>,
    );

    expect(markup).toContain('aria-label="Cours invisible"');
    expect(markup).not.toContain('data-tip="Cours invisible"');
    expect(markup).toContain(
      'aria-label="Rendre visible le cours Cours masqué"',
    );
  });

  it("affiche l'état de publication et les actions correspondantes", () => {
    const markup = renderToStaticMarkup(
      <MemoryRouter>
        <CourseList
          coursesList={[course, unpublishedCourse]}
          onRefreshCourses={vi.fn()}
        />
      </MemoryRouter>,
    );

    // Seul le cours en préparation affiche le badge textuel « Non publié ».
    expect(markup.match(/Non publié/g)).toHaveLength(1);
    expect(markup).toContain(
      'aria-label="Publier le cours Cours en préparation"',
    );
    expect(markup).toContain(
      'aria-label="Rendre invisible le cours Cours principal"',
    );
  });

  it("affiche un menu d'actions sur chaque leçon", () => {
    const markup = renderToStaticMarkup(
      <MemoryRouter>
        <CourseList coursesList={[course]} onRefreshCourses={vi.fn()} />
      </MemoryRouter>,
    );

    expect(markup).toContain('aria-label="Actions pour Première leçon"');
    expect(markup).toContain('aria-label="Actions pour Deuxième leçon"');
    expect(markup).toContain('data-actions-count="4"');
    expect(markup).toContain("Accéder à la leçon");
    expect(markup).toContain("Rendre invisible");
    expect(markup).toContain("Rendre visible");
    expect(markup).toContain("Modifier la leçon");
    expect(markup).toContain("Supprimer la leçon");
    expect(markup).toContain("ml-auto self-center justify-self-end");
  });

  it("signale discrètement uniquement les leçons invisibles", () => {
    const markup = renderToStaticMarkup(
      <MemoryRouter>
        <CourseList coursesList={[course]} onRefreshCourses={vi.fn()} />
      </MemoryRouter>,
    );

    expect(markup.match(/aria-label="Leçon invisible"/g)).toHaveLength(1);
  });
});
