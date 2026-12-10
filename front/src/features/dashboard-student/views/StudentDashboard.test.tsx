import { act, type PropsWithChildren } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_DEMO_CONFIG, DemoContext } from "../../../store/DemoContext";

import StudentDashboard from "./StudentDashboard";

const dashboardState = vi.hoisted(() => ({
  onboardingRequired: false,
  shouldAutoRedirect: false,
  hasFollowUp: false,
  isLoadingLastLessons: false,
}));

vi.mock("../hooks/use-student-dashboard", () => ({
  useStudentDashboard: () => ({
    welcomeTitle: "Bonjour",
    welcomeMessage: "Bienvenue",
    lastLesson: undefined,
    remainingLessons: [],
    hasLastLessons: false,
    isLoadingLastLessons: dashboardState.isLoadingLastLessons,
    learningContext: {
      isLoading: false,
      isError: false,
      data: {
        hasAvailableContent: true,
        onboardingRequired: dashboardState.onboardingRequired,
        shouldAutoRedirect: dashboardState.shouldAutoRedirect,
        modulesToAssess: [],
      },
      refetch: vi.fn(),
    },
  }),
}));
vi.mock("../../../components/headers/Header", () => ({
  default: ({ title, children }: PropsWithChildren<{ title: string }>) => <header>{title}{children}</header>,
}));
vi.mock("../../../components/wrappers/PageWrapper", () => ({
  default: ({ children }: PropsWithChildren) => <main>{children}</main>,
}));
vi.mock("../../follow-up-form/usePendingFollowUp", () => ({
  usePendingFollowUp: () => ({
    form: dashboardState.hasFollowUp ? { formId: 1 } : null,
    isError: false,
    isLoading: false,
    retry: vi.fn(),
  }),
}));
vi.mock("../components/follow-up-hero", () => ({ default: () => <p>Formulaire à remplir</p> }));
vi.mock("../components/resume-parcours", () => ({ default: () => <p>Reprise du parcours</p> }));
vi.mock("../components/timeline/student-timeline", () => ({ default: () => <div /> }));
vi.mock("../components/right-side/feeling-feedback", () => ({ default: () => <div /> }));
vi.mock("../components/right-side/feedback-apprenant/student-accomplishments", () => ({ default: () => <div /> }));
vi.mock("../components/right-side/most-read-courses", () => ({ default: () => <div /> }));

describe("StudentDashboard", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    dashboardState.onboardingRequired = false;
    dashboardState.shouldAutoRedirect = false;
    dashboardState.hasFollowUp = false;
    dashboardState.isLoadingLastLessons = false;
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  it("place la reprise du questionnaire dans le bandeau de bienvenue", async () => {
    dashboardState.onboardingRequired = true;

    await act(async () => {
      root.render(
        <MemoryRouter initialEntries={["/student/dashboard"]}>
          <StudentDashboard />
        </MemoryRouter>,
      );
    });

    const resumeLink = container.querySelector('header a[href="/student/onboarding"]');
    expect(resumeLink?.textContent).toContain("Reprendre mon onboarding");
    expect(resumeLink?.querySelector("svg")).not.toBeNull();
    expect(container.textContent).not.toContain("Mon avancement");
    expect(container.textContent).not.toContain("Compléter mon profil d’apprentissage");
  });

  it("affiche le tableau de bord étudiant en démo sans relancer le questionnaire", async () => {
    dashboardState.onboardingRequired = true;
    dashboardState.shouldAutoRedirect = true;

    await act(async () => {
      root.render(
        <DemoContext value={{ ...DEFAULT_DEMO_CONFIG, demoMode: true, isConfigLoaded: true }}>
          <MemoryRouter initialEntries={["/student/dashboard"]}>
            <StudentDashboard />
          </MemoryRouter>
        </DemoContext>,
      );
    });

    expect(container.querySelector(".grid")).not.toBeNull();
    expect(container.querySelector('a[href="/student/onboarding"]')).toBeNull();
  });

  it("affiche un squelette tant que les dernières leçons chargent", () => {
    dashboardState.isLoadingLastLessons = true;
    act(() =>
      root.render(
        <MemoryRouter>
          <StudentDashboard />
        </MemoryRouter>,
      ),
    );

    expect(container.querySelector('[aria-label="Chargement de votre reprise"]')).not.toBeNull();
    expect(container.textContent).not.toContain("Reprise du parcours");
  });

  it("remplace la reprise par le formulaire de suivi à remplir", () => {
    dashboardState.hasFollowUp = true;
    act(() =>
      root.render(
        <MemoryRouter>
          <StudentDashboard />
        </MemoryRouter>,
      ),
    );

    expect(container.textContent).toContain("Formulaire à remplir");
    expect(container.textContent).not.toContain("Reprise du parcours");
  });
});
