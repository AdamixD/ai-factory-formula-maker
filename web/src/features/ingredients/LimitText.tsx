import { StatusBadge } from "@/components/blocks/data-table";
import { useFormat } from "@/components/blocks/i18n";
import type { EffectiveLimit, LimitForm } from "@/domain/ingredient";
import { KIND, MISSING, NOT_RESTRICTED, percentText, WITH_CONDITION } from "./labels";

// How a limit reads (US-02 grilling; spec FR-007): the effective limit with its kind, a text
// condition by its text, "bez ograniczeń" or "brak danych".

export function EffectiveLimitText({ limit }: { limit: EffectiveLimit }) {
  const format = useFormat();
  switch (limit.state) {
    case "missing":
      return <StatusBadge label={MISSING} tone="warning" />;
    case "not-restricted":
      return <span className="text-muted-foreground">{NOT_RESTRICTED}</span>;
    case "number":
      return (
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="tabular-nums">{percentText(format, limit.value)}</span>
          <span className="text-muted-foreground">{KIND[limit.kind].short}</span>
          {limit.withCondition ? <StatusBadge label={WITH_CONDITION} tone="info" /> : null}
        </span>
      );
    case "text":
      return (
        <span className="grid gap-1">
          {limit.texts.map((t) => (
            <span key={t.kind}>
              {t.text} <span className="text-muted-foreground">{KIND[t.kind].short}</span>
            </span>
          ))}
        </span>
      );
  }
}

/**
 * One recorded limit (a slot of the details page). A slot without a limit reads "–": "brak danych"
 * belongs to a product type with neither a legal nor an internal limit (glossary, missing limit).
 */
export function LimitFormText({ form }: { form: LimitForm | null }) {
  const format = useFormat();
  if (!form) return <span className="text-muted-foreground">–</span>;
  if (form.type === "number") return <span className="tabular-nums">{percentText(format, form.value)}</span>;
  if (form.type === "text") return <span>{form.text}</span>;
  return <span className="text-muted-foreground">{NOT_RESTRICTED}</span>;
}
