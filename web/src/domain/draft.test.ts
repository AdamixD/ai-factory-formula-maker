import { describe, expect, it } from "vitest";
import { currentUserOf, USERS } from "@/mocks/data/users";
import { PERSON_IDS } from "@/mocks/data/ids";
import { sampleFormula as formula, sampleVersion as version } from "@/test/samples";
import { discardsFormula, mayCopy, mayDiscard, mayTakeOver } from "./draft";
import { type Formula, findShownVersion, findVersion, FormulaSchema, shownVersions } from "./formula";
import { nextVariant } from "./variant";

// Taking over, discarding and copying a draft (US-09; FR-22, FR-23, FR-35; BR-12, BR-26;
// specs/034-copy-take-over-discard research R1, R2, R4). That a number is never used again is the
// vector formula-number-unique (src/domain/invariants.test.ts).

const person = (key: keyof typeof PERSON_IDS) => currentUserOf(USERS.find((u) => u.id === PERSON_IDS[key])!);
const discard = (f: Formula, id: string): Formula => ({
  ...f,
  versions: f.versions.map((v) => (v.id === id ? { ...v, versionStatusCode: "discarded" as const, deviations: [], acknowledgements: [] } : v)),
});
const variant = (f: Formula, letter: string) => ({ ...f.versions[0]!, id: `00000003-0000-4000-8000-9000000000${letter.charCodeAt(0)}`, variantLetterCode: letter });

describe("mayTakeOver", () => {
  it("lets another author take over a draft", () => {
    expect(mayTakeOver(person("kamil"), version("KN-07", "3A"))).toBe(true);
    expect(mayTakeOver(person("anna"), version("KN-07", "3A"))).toBe(true);
  });

  it("refuses the author, a submitted variant, an approved version and users without Formula.Author", () => {
    expect(mayTakeOver(person("tomasz"), version("KN-07", "3A"))).toBe(false);
    expect(mayTakeOver(person("tomasz"), version("KN-07", "3B"))).toBe(false);
    expect(mayTakeOver(person("kamil"), version("KN-07", "2"))).toBe(false);
    for (const key of ["piotr", "ewa", "julia"] as const) expect(mayTakeOver(person(key), version("KN-07", "3A"))).toBe(false);
    expect(mayTakeOver(null, version("KN-07", "3A"))).toBe(false);
  });
});

describe("mayDiscard", () => {
  it("lets only the author discard a draft", () => {
    expect(mayDiscard(person("tomasz"), version("KN-07", "3A"))).toBe(true);
    expect(mayDiscard(person("kamil"), version("KN-07", "3A"))).toBe(false);
  });

  it("refuses a submitted variant, even to its author", () => {
    expect(mayDiscard(person("kamil"), version("KN-07", "3B"))).toBe(false);
  });
});

describe("mayCopy", () => {
  it("lets any author copy any version they can open, not a discarded one", () => {
    expect(mayCopy(person("tomasz"), version("KN-07", "3B"))).toBe(true);
    expect(mayCopy(person("anna"), version("KN-07", "2"))).toBe(true);
    expect(mayCopy(person("ewa"), version("KN-07", "2"))).toBe(false);
    expect(mayCopy(person("julia"), version("KN-07", "2"))).toBe(false);
    expect(mayCopy(person("tomasz"), { versionStatusCode: "discarded" })).toBe(false);
  });
});

describe("discardsFormula", () => {
  it("discards the formula with its only version", () => {
    expect(discardsFormula(formula("TN-03"), version("TN-03", "1A"))).toBe(true);
  });

  it("keeps a formula with an approved version or another variant that is not discarded", () => {
    expect(discardsFormula(formula("KN-07"), version("KN-07", "3A"))).toBe(false);
    const tn03 = formula("TN-03");
    const b = variant(tn03, "B");
    const twoVariants = { ...tn03, versions: [b, ...tn03.versions] };
    expect(discardsFormula(twoVariants, b)).toBe(false);
    expect(discardsFormula(discard(twoVariants, version("TN-03", "1A").id), b)).toBe(true);
  });
});

describe("a discarded variant", () => {
  it("keeps its letter, so the next variant takes the one after it", () => {
    const kn07 = formula("KN-07");
    const c = variant(kn07, "C");
    expect(nextVariant(discard({ ...kn07, versions: [c, ...kn07.versions] }, c.id))).toEqual({ versionSeqNum: 3, variantLetterCode: "D" });
  });

  it("is on record but never shown or chosen", () => {
    const id = version("KN-07", "3A").id;
    const kn07 = discard(formula("KN-07"), id);
    expect(FormulaSchema.safeParse(kn07).success).toBe(true);
    expect(findVersion(kn07, id)?.versionStatusCode).toBe("discarded");
    expect(findShownVersion(kn07, id)).toBeUndefined();
    expect(shownVersions(kn07.versions).map((v) => v.versionStatusCode)).not.toContain("discarded");
  });
});
