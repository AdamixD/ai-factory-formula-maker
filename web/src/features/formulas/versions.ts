import { findShownVersion, type Formula, type FormulaVersion, openVariants, shownVersions } from "@/domain/formula";

// Which version a formula's page shows (US-03; shared by "Skład" and "Partia", US-07; US-06
// Clarification 7, specs/029-parallel-variants research R7).

/**
 * The version the page opens with: the viewer's open variant changed last, otherwise any open
 * variant changed last, otherwise the version in force, otherwise the newest.
 */
export function defaultVersion(formula: Formula, userId: string | null): FormulaVersion | undefined {
  const open = openVariants(formula.versions);
  return open.find((v) => v.author.id === userId) ?? open[0] ?? formula.versions.find((v) => v.versionStatusCode === "approved") ?? shownVersions(formula.versions)[0];
}

/** The version the page shows: the one whose id is in the address (`?version=<id>`), otherwise the default; never a discarded one (US-09 research R6). */
export function chosenVersion(formula: Formula, id: string, userId: string | null): FormulaVersion | undefined {
  return (id ? findShownVersion(formula, id) : undefined) ?? defaultVersion(formula, userId);
}
