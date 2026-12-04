import type { Formula, FormulaVersion } from "./formula";
import type { PersonRef } from "./user";
import { can, type User } from "./user";

// Taking over, discarding and copying a draft (US-09; FR-22, FR-23, FR-24; BR-12, BR-26;
// specs/034-copy-take-over-discard research R1, R2, R4, R5). The mock refuses and the screens offer
// with the same rules.

type Person = Pick<User, "id" | "role">;
type Version = Pick<FormulaVersion, "state" | "author">;

/** Another technologist takes over a draft variant whose author is someone else (FR-23, Clarification 1). */
export const mayTakeOver = (user: Person | null, version: Version | undefined): boolean =>
  Boolean(user && version && version.state === "draft" && version.author.id !== user.id && can(user.role, "formulas.edit"));

/** Only the author discards, and only a draft (FR-24, Clarification 2). */
export const mayDiscard = (user: Person | null, version: Version | undefined): boolean =>
  Boolean(user && version && version.state === "draft" && version.author.id === user.id && can(user.role, "formulas.edit"));

/** Anyone who edits formulas copies any version they can open, never a discarded one (FR-22, Clarification 4). */
export const mayCopy = (user: Person | null, version: Pick<FormulaVersion, "state"> | undefined): boolean =>
  Boolean(user && version && version.state !== "discarded" && can(user.role, "formulas.edit"));

/**
 * Whether discarding a version discards its formula: the formula has no approved or superseded
 * version and every other version is already discarded (FR-24, Clarification 3).
 */
export function discardsFormula(formula: Pick<Formula, "versions">, version: Pick<FormulaVersion, "version" | "letter">): boolean {
  return formula.versions.every(
    (v) => (v.version === version.version && v.letter === version.letter) || v.state === "discarded",
  );
}

/** Who discarded a formula and when; its number is reserved for ever (BR-12). */
export interface Reservation {
  by: PersonRef;
  at: string;
}

/**
 * The refusal of a reserved number, with the date in the product's medium format and the person
 * after a colon, never declined (research R4): "Numer TN-03 należał do receptury odrzuconej
 * 15 gru 2026 (odrzucenie: Kamil Duda). Podaj inny numer."
 */
export function reservedRefusal(number: string, reservation: Reservation): string {
  // The same medium date as the screens (createFormat("pl").date); a date without a time is local.
  const date = new Intl.DateTimeFormat("pl", { dateStyle: "medium" }).format(new Date(`${reservation.at}T00:00:00`));
  return `Numer ${number} należał do receptury odrzuconej ${date} (odrzucenie: ${reservation.by.name}). Podaj inny numer.`;
}
