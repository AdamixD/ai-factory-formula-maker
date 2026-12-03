// Which raw materials each sample formula version uses (specs/011-raw-material-catalogue/research.md
// R1). KN-07 follows SRC-06@v1 rows 3–16; the others agree with the notes of ./formulas.ts. US-03
// replaces this table with the formula lines (phases and shares) it is derived from.

const KN_07 = ["S-001", "S-002", "S-004", "S-005", "S-015", "S-006", "S-007", "S-008", "S-009", "S-010", "S-011", "S-012", "S-014", "S-016"];

export const USAGE: Record<string, Record<number, readonly string[]>> = {
  "KN-07": { 1: KN_07, 2: KN_07, 3: KN_07 },
  "SR-11": { 1: ["S-001", "S-002", "S-004", "S-005", "S-015", "S-011", "S-012"] },
  "KR-15": { 1: ["S-001", "S-002", "S-006", "S-007", "S-008", "S-009", "S-010", "S-015", "S-011"] },
  "BL-05": { 1: ["S-001", "S-002", "S-003", "S-006", "S-007", "S-008", "S-015", "S-011", "S-012", "S-014"] },
  "SZ-02": { 1: ["S-001", "S-016", "S-002", "S-015", "S-011", "S-014"] },
  "ŻM-04": {
    1: ["S-001", "S-013", "S-002", "S-015", "S-011", "S-016"],
    2: ["S-001", "S-013", "S-002", "S-015", "S-011", "S-016"],
  },
  "ML-09": {
    1: ["S-001", "S-006", "S-002", "S-011", "S-012", "S-014"],
    2: ["S-001", "S-006", "S-002", "S-011", "S-012", "S-014"],
  },
  "TN-03": { 1: ["S-001", "S-013", "S-004", "S-002", "S-011"] },
};
