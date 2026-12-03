import { CircleAlertIcon } from "lucide-react";
import { useFormat } from "@/components/blocks/i18n";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { fromThousandths } from "@/domain/composition";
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
  switch (applied.state) {
    case "number":
      return `przy limicie ${percentText(format, applied.value)}`;
    case "text":
      return `przy warunku ${applied.texts.map((t) => `„${t.text}”`).join(" i ")}`;
    case "missing":
      return `przy: ${MISSING}`;
    case "not-restricted":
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
            <li key={issue.inci}>
              {issue.inci} {percentText(format, fromThousandths(issue.total))} – zatwierdzono {appliedText(format, issue.applied)}, aktualny limit{" "}
              {KIND[issue.current.kind].word} {percentText(format, fromThousandths(issue.current.value))}.
            </li>
          ))}
        </ul>
        <p>{FIX_IS_NEW_VERSION}</p>
      </AlertDescription>
    </Alert>
  );
}
