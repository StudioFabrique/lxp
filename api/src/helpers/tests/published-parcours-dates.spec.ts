import { assertParcoursDatesEditable } from "../published-parcours-dates.ts";

const dates = {
  startDate: "2026-09-01T00:00:00.000Z",
  endDate: "2027-04-02T00:00:00.000Z",
};
const published = { isPublished: true, ...dates };

describe("assertParcoursDatesEditable", () => {
  it.each([
    ["début", { ...dates, startDate: "2026-09-02" }],
    ["fin", { ...dates, endDate: "2027-05-02" }],
    ["effacement", { ...dates, endDate: null }],
  ])("refuse un changement sur un parcours publié : %s", (_case, next) => {
    expect(() => assertParcoursDatesEditable(published, next)).toThrow(
      expect.objectContaining({ statusCode: 409 }),
    );
  });

  it("accepte les mêmes dates, ou tout changement en brouillon", () => {
    expect(() =>
      assertParcoursDatesEditable(published, {
        startDate: "2026-09-01",
        endDate: "2027-04-02",
      }),
    ).not.toThrow();
    expect(() =>
      assertParcoursDatesEditable(
        { ...published, isPublished: false },
        { startDate: null, endDate: null },
      ),
    ).not.toThrow();
  });
});
