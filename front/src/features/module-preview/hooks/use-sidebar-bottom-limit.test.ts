import { describe, expect, it } from "vitest";

import { sidebarLimitHeight } from "./use-sidebar-bottom-limit";

const base = { sidebarTop: 300, limitBottom: 600, pageEnd: 900, cardFits: true };

describe("sidebarLimitHeight", () => {
  it("descend jusqu'au bas de la page quand la carte de contenu tient dans un écran", () => {
    expect(sidebarLimitHeight(base)).toBe(600);
  });

  it("s'arrête au bas de la carte de contenu quand elle est plus haute qu'un écran", () => {
    expect(sidebarLimitHeight({ ...base, limitBottom: 1500, pageEnd: 1600, cardFits: false })).toBe(1200);
  });

  it("ne remonte jamais au-dessus du bas de la carte de contenu", () => {
    expect(sidebarLimitHeight({ ...base, limitBottom: 950, pageEnd: 900 })).toBe(650);
  });

  it("garde le bas de la carte de contenu quand le bas de la page est inconnu", () => {
    expect(sidebarLimitHeight({ ...base, pageEnd: null })).toBe(300);
  });

  it("ne limite pas la colonne sans carte de contenu", () => {
    expect(sidebarLimitHeight({ ...base, limitBottom: null })).toBeNull();
  });

  it("ne devient jamais négative", () => {
    expect(sidebarLimitHeight({ ...base, sidebarTop: 2000, limitBottom: 400, pageEnd: 500 })).toBe(0);
  });
});
