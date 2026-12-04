import { describe, expect, it } from "vitest";
import { seedFormulas } from "@/mocks/data/formulas";
import { USERS } from "@/mocks/data/users";
import { discardsFormula, mayCopy, mayDiscard, mayTakeOver, reservedRefusal } from "./draft";
import { type Formula, findShownVersion, findVersion, FormulaSchema, shownVersions } from "./formula";
import type { User } from "./user";
import { nextVariant } from "./variant";

// Taking over, discarding and copying a draft (US-09; FR-22, FR-23, FR-24; BR-12, BR-26;
// specs/034-copy-take-over-discard research R1, R2, R4).

const formula = (number: string): Formula => {
  const found = seedFormulas().find((f) => f.number === number);
  if (!found) throw new Error(number);
  return found;
};
const person = (id: string): User => USERS.find((u) => u.id === `u-${id}`)!;
const version = (number: string, key: string) => findVersion(formula(number), key)!;
const discard = (f: Formula, key: string): Formula => ({
  ...f,
  versions: f.versions.map((v) => (`${v.version}${v.letter ?? ""}` === key ? { ...v, state: "discarded" as const, deviations: [], acknowledgements: [] } : v)),
});

describe("mayTakeOver", () => {
  it("lets another technologist or senior technologist take over a draft", () => {
    expect(mayTakeOver(person("kamil-duda"), version("KN-07", "3A"))).toBe(true);
    expect(mayTakeOver(person("anna-kowal"), version("KN-07", "3A"))).toBe(true);
  });

  it("refuses the author, a submitted variant, an approved version and roles that do not edit formulas", () => {
    expect(mayTakeOver(person("tomasz-wrobel"), version("KN-07", "3A"))).toBe(false);
    expect(mayTakeOver(person("tomasz-wrobel"), version("KN-07", "3B"))).toBe(false);
    expect(mayTakeOver(person("kamil-duda"), version("KN-07", "2"))).toBe(false);
    for (const id of ["piotr-nowicki", "ewa-lis", "julia-bak"]) expect(mayTakeOver(person(id), version("KN-07", "3A"))).toBe(false);
    expect(mayTakeOver(null, version("KN-07", "3A"))).toBe(false);
  });
});

describe("mayDiscard", () => {
  it("lets only the author discard a draft", () => {
    expect(mayDiscard(person("tomasz-wrobel"), version("KN-07", "3A"))).toBe(true);
    expect(mayDiscard(person("kamil-duda"), version("KN-07", "3A"))).toBe(false);
  });

  it("refuses a submitted variant, even to its author", () => {
    expect(mayDiscard(person("kamil-duda"), version("KN-07", "3B"))).toBe(false);
  });
});

describe("mayCopy", () => {
  it("lets anyone who edits formulas copy any version they can open, not a discarded one", () => {
    expect(mayCopy(person("tomasz-wrobel"), version("KN-07", "3B"))).toBe(true);
    expect(mayCopy(person("anna-kowal"), version("KN-07", "2"))).toBe(true);
    expect(mayCopy(person("ewa-lis"), version("KN-07", "2"))).toBe(false);
    expect(mayCopy(person("julia-bak"), version("KN-07", "2"))).toBe(false);
    expect(mayCopy(person("tomasz-wrobel"), { state: "discarded" })).toBe(false);
  });
});

describe("discardsFormula", () => {
  it("discards the formula with its only version", () => {
    expect(discardsFormula(formula("TN-03"), { version: 1, letter: "A" })).toBe(true);
  });

  it("keeps a formula with an approved version or another variant that is not discarded", () => {
    expect(discardsFormula(formula("KN-07"), { version: 3, letter: "A" })).toBe(false);
    const tn03 = formula("TN-03");
    const twoVariants = { ...tn03, versions: [{ ...tn03.versions[0]!, letter: "B" }, ...tn03.versions] };
    expect(discardsFormula(twoVariants, { version: 1, letter: "B" })).toBe(false);
    expect(discardsFormula(discard(twoVariants, "1A"), { version: 1, letter: "B" })).toBe(true);
  });
});

describe("a discarded variant", () => {
  it("keeps its letter, so the next variant takes the one after it", () => {
    const kn07 = formula("KN-07");
    const withC = { ...kn07, versions: [{ ...kn07.versions[0]!, letter: "C" }, ...kn07.versions] };
    expect(nextVariant(discard(withC, "3C"))).toEqual({ version: 3, letter: "D" });
  });

  it("is on record but never shown or chosen", () => {
    const kn07 = discard(formula("KN-07"), "3A");
    expect(FormulaSchema.safeParse(kn07).success).toBe(true);
    expect(findVersion(kn07, "3A")?.state).toBe("discarded");
    expect(findShownVersion(kn07, "3A")).toBeUndefined();
    expect(shownVersions(kn07.versions).map((v) => v.state)).not.toContain("discarded");
  });

  it("cannot be a formula's last version", () => {
    expect(FormulaSchema.safeParse(discard(formula("TN-03"), "1A")).success).toBe(false);
  });
});

describe("reservedRefusal", () => {
  it("names the date and the person without declining the name", () => {
    expect(reservedRefusal("TN-03", { by: { id: "u-kamil-duda", name: "Kamil Duda" }, at: "2026-12-15" })).toBe(
      "Numer TN-03 należał do receptury odrzuconej 15 gru 2026 (odrzucenie: Kamil Duda). Podaj inny numer.",
    );
  });
});
