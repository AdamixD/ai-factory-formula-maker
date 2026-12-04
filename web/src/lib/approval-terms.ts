import type { ApprovalBlock } from "@/domain/approval";

// The words of the approval of a version (US-05; specs/020-version-approval), shared by the mock's
// refusals and the screens so both say the same (NFR-01). Totals and limits are thousandths of a
// percent, shown with 3 decimals and a decimal comma, as the limit check shows them (US-04).

/** "0,900 %" – values stay below 1 000 %, so no thousands separator is needed. */
export const percentOfThousandths = (thousandths: number) => `${(thousandths / 1000).toFixed(3).replace(".", ",")} %`;

/** Why a draft cannot be submitted (FR-12, BR-01). */
export const submissionRefusalText = (total: number) => `Suma składu to ${percentOfThousandths(total)}; przesłać można tylko 100,00 % ±0,01 %.`;

/** Why a version cannot be approved (FR-14; BR-06, BR-07). */
export function blockText(block: ApprovalBlock): string {
  const limit = percentOfThousandths(block.limit);
  return block.kind === "legal"
    ? `${block.inci} przekracza limit prawny ${limit}; tej wersji nie można zatwierdzić.`
    : `${block.inci} przekracza limit wewnętrzny ${limit} – wymaga przyjętego odstępstwa.`;
}

/** Who approves and who decides deviations (BR-09; spec Clarifications 2). */
export const FOUR_EYES = "Wersję zatwierdza recenzent, który jej nie edytował.";
export const FOUR_EYES_DEVIATION = "Odstępstwo przyjmuje kierownik R&D, który nie edytował wersji.";

/** A legal limit allows no deviation (BR-06). */
export const NO_DEVIATION_FROM_LEGAL = "od limitu prawnego nie ma odstępstwa";

/** The lapse of an accepted deviation (spec FR-010). */
export const lapseText = (acceptedTotal: number) => `suma składnika wzrosła ponad przyjęte ${percentOfThousandths(acceptedTotal)}`;

const plural = new Intl.PluralRules("pl");

/** "1 ostrzeżenie", "3 ostrzeżenia", "5 ostrzeżeń", "22 ostrzeżenia" to acknowledge (FR-29). */
export function warningsText(count: number): string {
  const word = { one: "ostrzeżenie", few: "ostrzeżenia", many: "ostrzeżeń", other: "ostrzeżenia" }[plural.select(count) as "one" | "few" | "many" | "other"];
  return `${count} ${word} do potwierdzenia przez zatwierdzającego.`;
}
