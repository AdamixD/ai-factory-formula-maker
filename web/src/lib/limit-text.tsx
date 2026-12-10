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
  const conditions = limit.conditions ?? [];
  switch (limit.appliedLimitStateCode) {
    case "missing":
      return <StatusBadge label={MISSING} tone="warning" />;
    case "not_restricted":
      return <span className="text-muted-foreground">{NOT_RESTRICTED}</span>;
    case "number":
      return (
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="tabular-nums">{percentText(format, limit.maxSharePct ?? "0")}</span>
          {limit.limitKindCode ? <span className="text-muted-foreground">{kind(limit.limitKindCode)}</span> : null}
          {conditions.length > 0 ? <StatusBadge label={WITH_CONDITION} tone="info" /> : null}
        </span>
      );
    case "text":
      return (
        <span className="grid gap-1">
          {conditions.map((t) => (
            <span key={t.limitKindCode}>
              {t.conditionDesc} <span className="text-muted-foreground">{kind(t.limitKindCode)}</span>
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
  if (form.limitFormCode === "number") return <span className="tabular-nums">{percentText(format, form.maxSharePct ?? "0")}</span>;
  if (form.limitFormCode === "text") return <span>{form.conditionDesc}</span>;
  return <span className="text-muted-foreground">{NOT_RESTRICTED}</span>;
}
