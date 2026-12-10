import type { PhaseLetter } from "@/domain/composition";

// The compositions of the sample formula versions (specs/014-formula-editor/research.md R8). KN-07
// v3 is Tomasz Wróbel's sheet as it is (SRC-06@v1 rows 3–16, total 99.98 %, water typed, not
// q.s.). KN-07 v1 and v2 are RECONSTRUCTED for the prototype – the sheet of v3 is the only source:
// v1 holds the same lines with water q.s.; v2 the same with Phenoxyethanol 0.800 %, because it was
// approved after the internal limit of 0.8 % took effect (SRC-02@v1 §5.1; product owner,
// 2026-12-03). KN-07 v3 B is INVENTED for US-06: v3's lines with Phenoxyethanol 0.600 %, Sensiva
// SC 50 0.400 % and water 72.250 % (total 100.000 %; product owner, 2026-12-04). The other
// formulas are fictitious and agree with the notes of ./formulas.ts.

/** A stored line: the raw material's code and its share; `"q.s."` marks the q.s. water line. */
export type SeedLine = readonly [code: string, share: string];
export type SeedPhase = { letter: PhaseLetter; description: string; lines: readonly SeedLine[] };

const A = "wodna";
const B = "olejowa";
const C = "chłodzenia (cool-down)";

const kn07 = (water: string, phenoxyethanol: string, sensiva = "0.1"): SeedPhase[] => [
  {
    letter: "a",
    description: A,
    lines: [
      ["S-001", water],
      ["S-002", "5"],
      ["S-004", "4"],
      ["S-005", "0.2"],
      ["S-015", "0.3"],
    ],
  },
  {
    letter: "b",
    description: B,
    lines: [
      ["S-006", "8"],
      ["S-007", "3"],
      ["S-008", "2.5"],
      ["S-009", "3"],
      ["S-010", "0.5"],
    ],
  },
  {
    letter: "c",
    description: C,
    lines: [
      ["S-011", phenoxyethanol],
      ["S-012", sensiva],
      ["S-014", "0.2"],
      ["S-016", "0.05"],
    ],
  },
];

const zm04 = (salicylicAcid: string): SeedPhase[] => [
  {
    letter: "a",
    description: A,
    lines: [
      ["S-001", "q.s."],
      ["S-013", salicylicAcid],
      ["S-002", "3"],
      ["S-015", "0.8"],
    ],
  },
  {
    letter: "c",
    description: "zimna – konserwant",
    lines: [
      ["S-011", "0.8"],
      ["S-016", "0.1"],
    ],
  },
];

const ml09 = (oil: string): SeedPhase[] => [
  {
    letter: "a",
    description: A,
    lines: [
      ["S-001", "q.s."],
      ["S-002", "3"],
    ],
  },
  { letter: "b", description: B, lines: [["S-006", oil]] },
  {
    letter: "c",
    description: C,
    lines: [
      ["S-011", "0.8"],
      ["S-012", "0.2"],
      ["S-014", "0.2"],
    ],
  },
];

/** By formula, then by version key ("3A", or "2" for a version without a letter; specs/029-parallel-variants research R1). */
export const SEED_COMPOSITIONS: Record<string, Record<string, SeedPhase[]>> = {
  "KN-07": { 1: kn07("q.s.", "0.9"), 2: kn07("q.s.", "0.8"), "3A": kn07("72.23", "0.9"), "3B": kn07("72.25", "0.6", "0.4") },
  "SR-11": {
    1: [
      {
        letter: "a",
        description: A,
        lines: [
          ["S-001", "q.s."],
          ["S-002", "3"],
          ["S-004", "4.95"],
          ["S-005", "0.5"],
          ["S-015", "0.2"],
        ],
      },
      {
        letter: "c",
        description: C,
        lines: [
          ["S-011", "0.7"],
          ["S-012", "0.3"],
        ],
      },
    ],
  },
  "KR-15": {
    1: [
      {
        letter: "a",
        description: A,
        lines: [
          ["S-001", "q.s."],
          ["S-002", "4"],
          ["S-015", "0.3"],
        ],
      },
      {
        letter: "b",
        description: B,
        lines: [
          ["S-006", "10"],
          ["S-007", "4"],
          ["S-008", "3"],
          ["S-009", "5"],
          ["S-010", "0.8"],
        ],
      },
      { letter: "c", description: C, lines: [["S-011", "0.95"]] },
    ],
  },
  "BL-05": {
    1: [
      {
        letter: "a",
        description: A,
        lines: [
          ["S-001", "q.s."],
          ["S-002", "3"],
          ["S-003", "2"],
          ["S-015", "1.8"],
        ],
      },
      {
        letter: "b",
        description: B,
        lines: [
          ["S-006", "6"],
          ["S-007", "2.5"],
          ["S-008", "2"],
        ],
      },
      {
        letter: "c",
        description: C,
        lines: [
          ["S-011", "0.7"],
          ["S-012", "0.3"],
          ["S-014", "0.3"],
        ],
      },
    ],
  },
  "SZ-02": {
    1: [
      {
        letter: "a",
        description: A,
        lines: [
          ["S-001", "q.s."],
          ["S-016", "0.1"],
          ["S-002", "2"],
          ["S-015", "0.5"],
        ],
      },
      {
        letter: "c",
        description: C,
        lines: [
          ["S-011", "0.9"],
          ["S-014", "0.5"],
          ["S-016", "0.15"],
        ],
      },
    ],
  },
  "ŻM-04": { 1: zm04("1.5"), "2A": zm04("2") },
  "ML-09": { 1: ml09("12"), "2A": ml09("14") },
  "TN-03": {
    "1A": [
      {
        letter: "a",
        description: A,
        lines: [
          ["S-001", "q.s."],
          ["S-013", "1.5"],
          ["S-004", "2"],
          ["S-002", "3"],
        ],
      },
      { letter: "b", description: B, lines: [] },
      { letter: "c", description: C, lines: [["S-011", "0.6"]] },
    ],
  },
};
