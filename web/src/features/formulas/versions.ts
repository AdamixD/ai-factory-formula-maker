import type { Formula, FormulaVersion } from "@/domain/formula";

// Which version a formula's page shows (US-03; shared by "Skład" and "Partia", US-07).

/** The version "Skład" opens with: the open one, otherwise the one in force, otherwise the newest. */
function defaultVersion(formula: Formula): number {
  const open = formula.versions.find((v) => v.state === "draft" || v.state === "submitted");
  const current = formula.versions.find((v) => v.state === "approved");
  return (open ?? current ?? formula.versions[0])?.version ?? 1;
}

/** The version the page shows: the one in the address (`?version=`), otherwise the default. */
export function chosenVersion(formula: Formula, version: number): FormulaVersion | undefined {
  return formula.versions.find((v) => v.version === version) ?? formula.versions.find((v) => v.version === defaultVersion(formula));
}
