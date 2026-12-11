import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router";
import { afterEach, expect, it, vi } from "vitest";
import CreateCourseItem from "./create-course-item";
import type { CreateCourseFormValues } from "./course-form.types";

vi.mock("../../../course/api/course.api", () => ({
  courseApi: {
    queries: {
      lessonsToImport: (...key: unknown[]) => ({
        queryKey: key,
        queryFn: async () => ({ data: [] }),
      }),
    },
  },
}));

vi.mock("./create-course-details-modal", () => ({
  default: ({
    onSubmit,
  }: {
    onSubmit: (values: CreateCourseFormValues) => Promise<boolean>;
  }) => (
    <button
      type="button"
      onClick={() =>
        void onSubmit({
          title: "Cours",
          description: "",
          visibility: true,
          tagIds: [1],
        })
      }
    >
      Valider la modale
    </button>
  ),
}));

let root: Root;
let container: HTMLDivElement;
afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

function render(isFirstCourse: boolean) {
  const onRequireAssignment = vi.fn();
  container = document.body.appendChild(document.createElement("div"));
  root = createRoot(container);
  act(() =>
    root.render(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter>
          <CreateCourseItem
            moduleId={1}
            parcoursTags={[]}
            isFirstCourse={isFirstCourse}
            onCreate={async () => 7}
            onAddContent={async () => true}
            onRequireAssignment={onRequireAssignment}
          />
        </MemoryRouter>
      </QueryClientProvider>,
    ),
  );
  return { onRequireAssignment };
}

function click(label: string) {
  const button = [...document.body.querySelectorAll("button")].find(
    (element) => element.textContent?.trim() === label,
  );
  expect(button).toBeDefined();
  act(() => button!.click());
}

it("ouvre directement la modale pour le premier cours", () => {
  render(true);
  click("Ajouter un cours");
  expect(document.body.textContent).toContain("Valider la modale");
});

it("demande d'abord le titre quand le module a déjà des cours", () => {
  render(false);
  click("Ajouter un cours");
  expect(document.body.textContent).not.toContain("Valider la modale");
  expect(container.querySelector("input")).not.toBeNull();
});

it("propose un devoir une fois le cours créé", async () => {
  const { onRequireAssignment } = render(true);
  click("Ajouter un cours");
  click("Valider la modale");
  await vi.waitFor(() =>
    expect(document.body.textContent).toContain(
      "Exiger la remise d’un devoir ?",
    ),
  );
  click("Exiger un devoir");
  expect(onRequireAssignment).toHaveBeenCalledWith(7);
});
