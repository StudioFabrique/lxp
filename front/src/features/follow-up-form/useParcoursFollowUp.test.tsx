import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { studentFollowUpKeys } from "./api/student-follow-up.api";
import { useParcoursFollowUp } from "./useParcoursFollowUp";

const Probe = () => <p>{String(useParcoursFollowUp(3, true))}</p>;

const read = (data: { formId: number | null; answeredAt: string | null }) => {
  const client = new QueryClient();
  client.setQueryData(studentFollowUpKeys.parcours(3), data);
  return renderToStaticMarkup(
    <QueryClientProvider client={client}>
      <Probe />
    </QueryClientProvider>,
  );
};

describe("useParcoursFollowUp", () => {
  it("propose le formulaire ouvert et sans réponse", () => {
    expect(read({ formId: 9, answeredAt: null })).toBe("<p>9</p>");
  });

  it("ne propose rien avant la fin du parcours ni après la réponse", () => {
    expect(read({ formId: null, answeredAt: null })).toBe("<p>null</p>");
    expect(read({ formId: 9, answeredAt: "2026-12-07" })).toBe("<p>null</p>");
  });
});
