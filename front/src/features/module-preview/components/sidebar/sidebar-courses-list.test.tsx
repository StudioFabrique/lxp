import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type Course from "../../../../utils/interfaces/course";
import type Lesson from "../../../../utils/interfaces/lesson";
import SidebarCoursesList from "./sidebar-courses-list";

vi.mock("./course-item", () => ({
  default: ({
    course,
    isOpen,
    disabled,
    onToggle,
    onToggleLessonReordering,
  }: {
    course: { id: number };
    isOpen: boolean;
    disabled: boolean;
    onToggle: () => void;
    onToggleLessonReordering: () => void;
  }) => (
    <>
      <button
        type="button"
        data-testid={`course-${course.id}`}
        data-open={isOpen}
        data-disabled={disabled}
        onClick={onToggle}
      />
      <button type="button" data-testid={`reorder-lessons-${course.id}`} onClick={onToggleLessonReordering} />
    </>
  ),
}));

vi.mock("../../../../components/guards/PermissionGuard", () => ({
  default: ({ children }: { children: React.ReactNode }) => children,
}));

vi.mock("../../../../../src/components/wrappers/FadeWrapper", () => ({
  default: ({ children }: { children: React.ReactNode }) => children,
}));

const roots: Root[] = [];

const lesson = { id: 11, title: "Première leçon" } as Lesson;
const course = {
  id: 1,
  title: "Premier cours",
  lessons: [lesson],
} as Course;

const renderCourses = (
  container: HTMLDivElement,
  disableCourseCreationFloating = false,
  calendarMode = false,
  orphanIds: number[] = [],
  onAddCalendarCourse = vi.fn(),
  calendarAdding = calendarMode,
  onSelectCalendarCourse = vi.fn(),
  displayedCourses: Course[] = [course],
  isReorderingActivities = false,
) => {
  let root = roots[0];
  if (!root) {
    root = createRoot(container);
    roots.push(root);
  }

  act(() => {
    root.render(
      <SidebarCoursesList
        calendarMode={calendarMode}
        calendarAdding={calendarAdding}
        calendarSelectedCourseId={calendarMode ? 1 : undefined}
        calendarOrphanIds={orphanIds}
        onAddCalendarCourse={onAddCalendarCourse}
        onSelectCalendarCourse={onSelectCalendarCourse}
        courses={displayedCourses}
        moduleProgress={0}
        selectedLesson={lesson}
        isReorderingActivities={isReorderingActivities}
        onSelectLesson={vi.fn()}
        onDeleteCourse={vi.fn().mockResolvedValue(undefined)}
        onEnableCourse={vi.fn().mockResolvedValue(undefined)}
        onPublishCourse={vi.fn().mockResolvedValue(undefined)}
        onUpdateCourse={vi.fn().mockResolvedValue(true)}
        onDeleteLesson={vi.fn().mockResolvedValue(undefined)}
        onCreateLesson={vi.fn().mockResolvedValue(11)}
        onUpdateLesson={vi.fn().mockResolvedValue(true)}
        disableCourseCreationFloating={disableCourseCreationFloating}
      >
        <span>Créer un cours</span>
        <span>Créer une activité</span>
      </SidebarCoursesList>,
    );
  });
};

const getCourseButton = (container: HTMLDivElement) => {
  const button = container.querySelector<HTMLButtonElement>(
    '[data-testid="course-1"]',
  );
  if (!button) throw new Error("Le cours de test n'a pas été rendu.");
  return button;
};

beforeEach(() => {
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      observe() {}
      disconnect() {}
    },
  );
});

afterEach(() => {
  roots.splice(0).forEach((root) => act(() => root.unmount()));
  vi.unstubAllGlobals();
});

describe("SidebarCoursesList pendant l'édition d'une activité texte", () => {
  it("ne fait pas flotter le bouton de création de cours", () => {
    const container = document.createElement("div");
    renderCourses(container, true);

    const createCourseButton = Array.from(
      container.querySelectorAll("span"),
    ).find((element) => element.textContent === "Créer un cours");
    const actionsContainer = createCourseButton?.parentElement;

    expect(actionsContainer).toBeTruthy();
    expect(actionsContainer?.classList.contains("sticky")).toBe(false);
    expect(actionsContainer?.classList.contains("backdrop-blur")).toBe(false);
  });
});

it("désactive les autres cours pendant la réorganisation des leçons", () => {
  const container = document.createElement("div");
  const secondCourse = { id: 2, title: "Deuxième cours", lessons: [] } as unknown as Course;
  renderCourses(container, false, false, [], vi.fn(), false, vi.fn(), [course, secondCourse]);

  const first = getCourseButton(container);
  const second = container.querySelector<HTMLButtonElement>('[data-testid="course-2"]')!;
  act(() => container.querySelector<HTMLButtonElement>('[data-testid="reorder-lessons-1"]')!.click());

  expect(first.closest("[inert]")).toBeNull();
  expect(second.closest("[inert]")).not.toBeNull();
  expect(container.textContent).not.toContain("Créer un cours");
  act(() => first.click());
  expect(first.dataset.open).toBe("true");

  act(() => container.querySelector<HTMLButtonElement>('[data-testid="reorder-lessons-1"]')!.click());
  expect(second.closest("[inert]")).toBeNull();
  expect(container.textContent).toContain("Créer un cours");
});

it("désactive tous les cours pendant la réorganisation des activités", () => {
  const container = document.createElement("div");
  const secondCourse = { id: 2, title: "Deuxième cours", lessons: [] } as unknown as Course;
  renderCourses(container, false, false, [], vi.fn(), false, vi.fn(), [course, secondCourse], true);

  expect(getCourseButton(container).dataset.disabled).toBe("true");
  expect(container.querySelector<HTMLButtonElement>('[data-testid="course-2"]')?.dataset.disabled).toBe("true");
});


describe("sidebar en mode calendrier", () => {
  it("cache les actions de création et d'import de cours", () => {
    const container = document.createElement("div");
    renderCourses(container, false, true);

    expect(container.textContent).not.toContain("Créer un cours");
  });

  it("sélectionne le cours du calendrier au clic et le déplie à la demande", () => {
    const container = document.createElement("div");
    const select = vi.fn();
    renderCourses(container, false, true, [], vi.fn(), false, select);
    const button = getCourseButton(container);
    expect(button.dataset.open).toBe("false");
    act(() => button.click());
    expect(select).toHaveBeenCalledWith(1);
    expect(button.dataset.open).toBe("true");
    act(() => button.click());
    expect(select).toHaveBeenCalledTimes(2);
    expect(button.dataset.open).toBe("false");
    renderCourses(container, false, true, [], vi.fn(), true, select);
    act(() => button.click());
    expect(select).toHaveBeenCalledTimes(2);
    renderCourses(container, false, false, [], vi.fn(), false, select);
    act(() => button.click());
    expect(select).toHaveBeenCalledTimes(2);
  });
  it("bloque le dépliage pendant l'ajout et indique où sélectionner un cours", () => {
    const container = document.createElement("div");
    renderCourses(container, false, true);
    const button = getCourseButton(container);
    expect(button.closest("[inert]")).toBeTruthy();
    expect(container.querySelector('[role="status"]')?.textContent).toContain("Cliquez sur un cours disponible ci-dessous");
    act(() => button.click());
    expect(button.dataset.open).toBe("false");
    expect(button.closest(".ring-primary")).toBeTruthy();
    expect(container.querySelector('[aria-label="Ajouter Premier cours au calendrier"]')).toBeNull();
    expect(button.closest(".opacity-30")).toBeTruthy();
  });
  it("permet seulement de sélectionner les cours orphelins pendant l'ajout", () => {
    const container = document.createElement("div");
    const onAdd = vi.fn();
    renderCourses(container, false, true, [1], onAdd);
    const add = container.querySelector<HTMLButtonElement>('[aria-label="Ajouter Premier cours au calendrier"]');
    expect(add).toBeTruthy();
    expect(add?.closest("[inert]")).toBeNull();
    act(() => add?.click());
    expect(onAdd).toHaveBeenCalledWith(1);
  });
});


it("permet le dépliage en mode calendrier hors ajout", () => {
  const container = document.createElement("div");
  renderCourses(container, false, true, [], vi.fn(), false);
  const button = getCourseButton(container);
  expect(button.closest("[inert]")).toBeNull();
  expect(container.querySelector('[role="status"]')).toBeNull();
  act(() => button.click());
  expect(button.dataset.open).toBe("true");
  act(() => button.click());
  expect(button.dataset.open).toBe("false");
});

describe("sidebar sans cours", () => {
  it("affiche un état vide suivi du bouton de création, sans barre flottante", () => {
    const container = document.createElement("div");
    renderCourses(container, false, false, [], vi.fn(), false, vi.fn(), []);

    expect(container.textContent).toContain("Aucun cours disponible");
    const create = Array.from(container.querySelectorAll("span")).find((element) => element.textContent === "Créer un cours");
    const bar = create?.parentElement?.parentElement;
    expect(bar?.classList.contains("sticky")).toBe(false);
    expect(bar?.classList.contains("bg-transparent")).toBe(true);
  });

  it("ne remonte pas le bouton de création à l'arrivée du premier cours", () => {
    const container = document.createElement("div");
    renderCourses(container, false, false, [], vi.fn(), false, vi.fn(), []);
    const findCreate = () => Array.from(container.querySelectorAll("span")).find((element) => element.textContent === "Créer un cours");
    const before = findCreate();

    renderCourses(container);

    expect(before).toBeTruthy();
    expect(findCreate()).toBe(before);
    expect(container.textContent).not.toContain("Aucun cours disponible");
  });
});

it("ouvre le cours de la leçon restaurée dès le premier affichage", () => {
  const container = document.createElement("div");
  const root = createRoot(container);
  roots.push(root);

  act(() => {
    root.render(
      <SidebarCoursesList
        courses={[course]}
        moduleProgress={0}
        selectedLesson={undefined}
        restoredLessonId={lesson.id}
        onSelectLesson={vi.fn()}
        onDeleteCourse={vi.fn()}
        onEnableCourse={vi.fn()}
        onPublishCourse={vi.fn()}
        onUpdateCourse={vi.fn()}
        onDeleteLesson={vi.fn()}
        onCreateLesson={vi.fn()}
        onUpdateLesson={vi.fn()}
      >
        {[null, null]}
      </SidebarCoursesList>,
    );
  });

  expect(
    container.querySelector('[data-testid="course-1"]')?.getAttribute("data-open"),
  ).toBe("true");
});
