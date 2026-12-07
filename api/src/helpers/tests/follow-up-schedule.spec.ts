import { addSendDelay, parcoursCompletionDate } from "../follow-up-schedule.ts";

const date = (value: string) => new Date(`${value}T00:00:00.000Z`);

describe("addSendDelay", () => {
  it.each([
    ["immediate", "2026-01-31"],
    ["1w", "2026-02-07"],
    ["3w", "2026-02-21"],
    ["1m", "2026-02-28"],
    ["6m", "2026-07-31"],
  ] as const)("applique le délai %s", (delay, expected) => {
    expect(addSendDelay(date("2026-01-31"), delay)).toEqual(date(expected));
  });
});

describe("parcoursCompletionDate", () => {
  const now = date("2026-06-15");
  const finished = new Map([
    [1, date("2026-03-01")],
    [2, date("2026-04-01")],
  ]);
  const completion = (
    lessonIds: number[],
    endDate: string | null,
  ) =>
    parcoursCompletionDate({
      lessonIds,
      finishedLessons: finished,
      endDate: endDate ? date(endDate) : null,
      now,
    });

  it("retient la dernière leçon terminée", () => {
    expect(completion([1, 2], null)).toEqual(date("2026-04-01"));
  });

  it("retient le premier des deux événements", () => {
    expect(completion([1, 2], "2026-02-01")).toEqual(date("2026-02-02"));
    expect(completion([1, 2], "2026-05-01")).toEqual(date("2026-04-01"));
  });

  it("se rabat sur la date de fin lorsqu'il reste des leçons", () => {
    expect(completion([1, 2, 3], "2026-05-01")).toEqual(date("2026-05-02"));
  });

  it("considère le parcours en cours sinon, journée de fin comprise", () => {
    expect(completion([1, 2, 3], "2026-06-15")).toBeNull();
    expect(completion([], null)).toBeNull();
  });
});
