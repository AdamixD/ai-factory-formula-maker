import { describe, expect, it } from "vitest";
import { compareCompositions } from "./comparison";
import type { Composition, Line, PhaseLetter } from "./composition";

// The comparison of two versions (US-06; FR-36; specs/029-parallel-variants research R8; T-03).

let id = 0;
const line = (code: string, share: number | null): Line => ({
  id: `l-${++id}`,
  rawMaterial: { code, tradeName: `Surowiec ${code}`, inci: code === "S-001" ? "Aqua" : `INCI ${code}`, function: "", active: true },
  share,
  qs: share === null,
});
const phase = (letter: PhaseLetter, lines: Line[]) => ({ letter, description: "", lines });
const side = (...phases: ReturnType<typeof phase>[]): Pick<Composition, "phases"> => ({ phases });

describe("compareCompositions", () => {
  it("shows identical compositions as having no differences", () => {
    const a = side(phase("A", [line("S-001", 90), line("S-002", 10)]));
    const result = compareCompositions(a, a);
    expect(result.identical).toBe(true);
    expect(result.rows.map((r) => r.markers)).toEqual([[], []]);
    expect(result.totals).toEqual({ left: 100_000, right: 100_000, difference: null });
  });

  it("marks a different share with the signed difference right minus left", () => {
    const left = side(phase("C", [line("S-011", 0.9), line("S-012", 0.1)]));
    const right = side(phase("C", [line("S-011", 0.6), line("S-012", 0.4)]));
    const rows = compareCompositions(left, right).rows;
    expect(rows.map((r) => [r.rawMaterial.code, r.markers, r.difference])).toEqual([
      ["S-011", ["share"], -300],
      ["S-012", ["share"], 300],
    ]);
  });

  it("marks a different total with the signed difference right minus left (FR-36, CR-005)", () => {
    // KN-07 v3 A 99,980 % beside v3 B 100,000 %: "inna suma +0,020"
    const left = side(phase("A", [line("S-001", 89.98), line("S-002", 10)]));
    const right = side(phase("A", [line("S-001", 90), line("S-002", 10)]));
    const result = compareCompositions(left, right);
    expect(result.totals).toEqual({ left: 99_980, right: 100_000, difference: 20 });
    expect(compareCompositions(right, left).totals.difference).toBe(-20);
    expect(result.identical).toBe(false);
  });

  it("marks lines on one side only, the right-only ones after the left side's rows", () => {
    const left = side(phase("A", [line("S-001", 95), line("S-002", 5)]));
    const right = side(phase("A", [line("S-001", 95), line("S-004", 5)]));
    const rows = compareCompositions(left, right).rows;
    expect(rows.map((r) => [r.rawMaterial.code, r.markers])).toEqual([
      ["S-001", []],
      ["S-002", ["only-left"]],
      ["S-004", ["only-right"]],
    ]);
    expect(compareCompositions(left, right).identical).toBe(false);
  });

  it("matches a raw material in another phase after those in the same phase", () => {
    const left = side(phase("A", [line("S-016", 0.05)]), phase("C", [line("S-016", 0.05)]));
    const right = side(phase("A", [line("S-016", 0.05)]), phase("B", [line("S-016", 0.1)]));
    const rows = compareCompositions(left, right).rows;
    expect(rows.map((r) => [r.left?.phase, r.right?.phase, r.markers, r.difference])).toEqual([
      ["A", "A", [], null],
      ["C", "B", ["phase", "share"], 50],
    ]);
  });

  it("compares a q.s. line by its computed share", () => {
    const left = side(phase("A", [line("S-001", null), line("S-002", 5)]));
    const right = side(phase("A", [line("S-001", 95), line("S-002", 5)]));
    const [water] = compareCompositions(left, right).rows;
    expect(water).toMatchObject({ left: { share: 95_000, qs: true }, right: { share: 95_000, qs: false }, markers: [] });
  });
});
