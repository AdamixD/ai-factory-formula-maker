import { StatusBadge } from "@/components/blocks/data-table";
import { useFormat } from "@/components/blocks/i18n";
import type { Total as TotalOf } from "@/domain/composition";
import { thousandthsOf } from "@/domain/decimal";
import { thousandthsText } from "./labels";

// The total of a composition under its lines (FR-09, BR-01; spec Clarifications): green within
// 100.00 % ±0.01 %, amber with what is missing or over, red when a q.s. water line cannot close it.
// The status is a labelled badge, never a colour alone (UX-TABLE-04).

export function Total({ total }: { total: TotalOf }) {
  const format = useFormat();
  const difference = thousandthsText(format, thousandthsOf(total.differenceSharePct));
  const badge =
    total.status === "within"
      ? { label: "W tolerancji", tone: "success" as const }
      : total.status === "missing"
        ? { label: `Brakuje ${difference} %`, tone: "warning" as const }
        : total.status === "excess"
          ? { label: `Nadmiar ${difference} %`, tone: "warning" as const }
          : { label: `Pozostałe składniki przekraczają 100 % o ${difference} %`, tone: "destructive" as const };
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2" role="status" aria-label="Suma składu">
      <p className="flex items-baseline gap-2">
        <span className="font-medium">Suma</span>
        <span className="font-medium tabular-nums">{thousandthsText(format, thousandthsOf(total.totalSharePct))} %</span>
      </p>
      <span className="flex items-center gap-2">
        <StatusBadge {...badge} />
        <span className="text-muted-foreground">Wymagane 100,00 % ±0,01 %</span>
      </span>
    </div>
  );
}
