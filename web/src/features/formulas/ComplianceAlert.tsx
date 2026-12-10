import { CircleAlertIcon } from "lucide-react";
import { useFormat } from "@/components/blocks/i18n";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { percentOf } from "@/domain/decimal";
import type { EffectiveLimit } from "@/domain/ingredient";
import type { ComplianceIssue } from "@/domain/limit-check";
import { KIND, MISSING, NOT_RESTRICTED, percentText } from "@/lib/limit-terms";
import { FIX_IS_NEW_VERSION, NOT_COMPLIANT } from "./labels";

// The compliance flag of an approved version, explained (US-04; FR-25, BR-16; spec FR-012): per
// flagged ingredient its total, the limit applied at approval and the current limit. Shown only to
// people who see the composition (spec Clarifications 3a).

type Format = ReturnType<typeof useFormat>;

/** "przy limicie 2,000 %", "przy: brak danych", "przy warunku „wg IFRA”", "przy: bez ograniczeń" (spec Clarifications). */
function appliedText(format: Format, applied: EffectiveLimit): string {
  switch (applied.appliedLimitStateCode) {
    case "number":
      return `przy limicie ${percentText(format, applied.maxSharePct ?? "0")}`;
    case "text":
      return `przy warunku ${(applied.conditions ?? []).map((t) => `„${t.conditionDesc}”`).join(" i ")}`;
    case "missing":
      return `przy: ${MISSING}`;
    case "not_restricted":
      return `przy: ${NOT_RESTRICTED}`;
  }
}

export function ComplianceAlert({ issues }: { issues: readonly ComplianceIssue[] }) {
  const format = useFormat();
  if (issues.length === 0) return null;
  return (
    <Alert variant="destructive">
      <CircleAlertIcon />
      <AlertTitle>{NOT_COMPLIANT}</AlertTitle>
      <AlertDescription>
        <ul className="grid gap-1">
          {issues.map((issue) => (
            <li key={issue.inciName}>
              {issue.inciName} {percentText(format, percentOf(issue.total))} – zatwierdzono {appliedText(format, issue.applied)}, aktualny limit{" "}
              {KIND[issue.current.kind].word} {percentText(format, percentOf(issue.current.value))}.
            </li>
          ))}
        </ul>
        <p>{FIX_IS_NEW_VERSION}</p>
      </AlertDescription>
    </Alert>
  );
}
