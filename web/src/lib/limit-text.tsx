import { StatusBadge } from "@/components/blocks/data-table";
import { useFormat } from "@/components/blocks/i18n";
import type { EffectiveLimit, LimitForm, LimitKind } from "@/domain/ingredient";
import { KIND, MISSING, NOT_RESTRICTED, percentText, WITH_CONDITION } from "./limit-terms";

// How limits read on screen, in the dictionary (US-02) and in the limit check of a formula (US-04);
// the terms are in ./limit-terms.ts.

/**
 * How an effective limit reads (US-02 grilling; spec FR-007 of 011): the number with its kind, a
 * text condition by its text, "bez ograniczeń" or "brak danych".
 */
export function EffectiveLimitText({ limit }: { limit: EffectiveLimit }) {
  const format = useFormat();
  const kind = (k: LimitKind) => KIND[k].short;
  switch (limit.state) {
    case "missing":
      return <StatusBadge label={MISSING} tone="warning" />;
    case "not-restricted":
      return <span className="text-muted-foreground">{NOT_RESTRICTED}</span>;
    case "number":
      return (
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="tabular-nums">{percentText(format, limit.value)}</span>
          <span className="text-muted-foreground">{kind(limit.kind)}</span>
          {limit.withCondition ? <StatusBadge label={WITH_CONDITION} tone="info" /> : null}
        </span>
      );
    case "text":
      return (
        <span className="grid gap-1">
          {limit.texts.map((t) => (
            <span key={t.kind}>
              {t.text} <span className="text-muted-foreground">{kind(t.kind)}</span>
            </span>
          ))}
        </span>
      );
  }
}

/**
 * One recorded limit (a slot of the dictionary's details page). A slot without a limit reads "–":
 * "brak danych" belongs to a product type with neither a legal nor an internal limit.
 */
export function LimitFormText({ form }: { form: LimitForm | null }) {
  const format = useFormat();
  if (!form) return <span className="text-muted-foreground">–</span>;
  if (form.type === "number") return <span className="tabular-nums">{percentText(format, form.value)}</span>;
  if (form.type === "text") return <span>{form.text}</span>;
  return <span className="text-muted-foreground">{NOT_RESTRICTED}</span>;
}
