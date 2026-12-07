import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { describe, expect, it, vi } from "vitest";

import { followUpFormKeys } from "../../follow-up-form/api/follow-up-form.api";
import type { FollowUpForm } from "../../follow-up-form/follow-up-form.types";
import { FOLLOW_UP_FILTER } from "../notification-filters";
import NotificationsList from "./NotificationsList";

vi.mock("../../../components/guards/PermissionGuard", () => ({
  default: ({ children }: { children: React.ReactNode }) => children,
}));

const form: FollowUpForm = {
  id: 1,
  parcoursId: 2,
  sendDelay: "immediate",
  responsesCount: 0,
  createdAt: "2026-12-07",
  updatedAt: "2026-12-07",
  parcours: {
    id: 2,
    title: "Parcours",
    endDate: null,
    formation: { id: 3, title: "Formation" },
  },
  questions: [{ id: 4, label: "Question", type: "free", choices: [] }],
};

const countCreateLinks = (forms: FollowUpForm[]) => {
  const client = new QueryClient();
  client.setQueryData(followUpFormKeys.list(), forms);
  const markup = renderToStaticMarkup(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <NotificationsList filter={FOLLOW_UP_FILTER} />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return markup.split('href="/admin/follow-up-forms/new"').length - 1;
};

describe("NotificationsList", () => {
  it.each([
    ["sans formulaire", []],
    ["avec un formulaire", [form]],
  ])("ne propose la création qu'une fois %s", (_case, forms) => {
    expect(countCreateLinks(forms)).toBe(1);
  });
});
