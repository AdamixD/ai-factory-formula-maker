import { StatusBadge } from "@/components/blocks/data-table";
import { useFormat } from "@/components/blocks/i18n";
import type { IngredientRow } from "./columns";
import { TO_VERIFY } from "./labels";

// The "Data weryfikacji" cell of the ingredient list: the oldest verification date, and the mark
// of an ingredient that waits for regulatory.

export function Verified({ row }: { row: IngredientRow }) {
  const format = useFormat();
  const date = row.summary.verificationDate;
  return (
    <span className="flex flex-wrap items-center gap-2">
      <span className="text-muted-foreground tabular-nums">{date ? format.date(date, "medium") : "–"}</span>
      {row.summary.toVerify ? <StatusBadge label={TO_VERIFY} tone="warning" /> : null}
    </span>
  );
}

