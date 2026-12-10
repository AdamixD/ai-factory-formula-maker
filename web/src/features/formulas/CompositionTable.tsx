import { ArrowDownIcon, ArrowUpIcon, MoreHorizontalIcon, PencilIcon, PlusIcon, Trash2Icon } from "lucide-react";
import type { ReactNode } from "react";
import { StatusBadge } from "@/components/blocks/data-table";
import { useFormat } from "@/components/blocks/i18n";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { type Composition, type FormulaLine as Line, type MoveDirection, type Phase, phaseLabel, shareOf } from "@/domain/composition";
import { exceededKindOf, isFlagged } from "@/domain/limit-check";
import type { LimitKind } from "@/domain/ingredient";
import { LIMIT_STATE, phaseName, thousandthsText } from "./labels";

// The composition of one version (US-03; FR-07, FR-08, FR-09, FR-04): one table, one body per
// phase with its header row, the lines in the author's order. A composition is a small grouped
// document, not a list of records, so it uses the table markup (specs/014-formula-editor research
// R7). The author of a draft gets the actions; everyone else reads it. A line whose ingredient is
// over a limit carries a mark naming the limit (US-04, spec FR-006).

export interface CompositionActions {
  addLine: (phase: Phase) => void;
  editLine: (line: Line, phase: Phase) => void;
  moveLine: (line: Line, direction: MoveDirection) => void;
  removeLine: (line: Line, phase: Phase) => void;
  describePhase: (phase: Phase) => void;
  removePhase: (phase: Phase) => void;
}

interface MenuItem {
  label: string;
  icon: ReactNode;
  onSelect: () => void;
  destructive?: boolean;
}

function Menu({ label, items }: { label: string; items: Array<MenuItem | "separator"> }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label={label} />}>
        <MoreHorizontalIcon />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-44">
        <DropdownMenuGroup>
          {items.map((item, index) =>
            item === "separator" ? (
              <DropdownMenuSeparator key={`separator-${index}`} />
            ) : (
              <DropdownMenuItem key={item.label} variant={item.destructive ? "destructive" : "default"} onClick={item.onSelect}>
                {item.icon}
                {item.label}
              </DropdownMenuItem>
            ),
          )}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

interface LineRowProps {
  line: Line;
  phase: Phase;
  index: number;
  exceeded?: LimitKind;
  /** The ingredient carries the compliance flag: the mark is red like the alert. */
  flagged?: boolean;
  actions?: CompositionActions;
}

function LineRow({ line, phase, index, exceeded, flagged, actions }: LineRowProps) {
  const format = useFormat();
  const share = shareOf(line);
  const name = `${line.rawMaterial.rawMaterialCode} ${line.rawMaterial.tradeName}`;
  const items: Array<MenuItem | "separator"> = actions
    ? [
        { label: "Zmień", icon: <PencilIcon />, onSelect: () => actions.editLine(line, phase) },
        ...(index > 0 ? [{ label: "Przesuń w górę", icon: <ArrowUpIcon />, onSelect: () => actions.moveLine(line, "up") }] : []),
        ...(index < phase.lines.length - 1 ? [{ label: "Przesuń w dół", icon: <ArrowDownIcon />, onSelect: () => actions.moveLine(line, "down") }] : []),
        "separator" as const,
        { label: "Usuń", icon: <Trash2Icon />, onSelect: () => actions.removeLine(line, phase), destructive: true },
      ]
    : [];
  return (
    <TableRow>
      <TableCell className="whitespace-normal">
        <span className="grid">
          <span className="flex flex-wrap items-center gap-2">
            <span>
              <span className="font-mono font-medium">{line.rawMaterial.rawMaterialCode}</span> <span className="font-medium">{line.rawMaterial.tradeName}</span>
            </span>
            {line.rawMaterial.rawMaterialStatusCode === "active" ? null : <StatusBadge label="Nieaktywny" tone="warning" />}
            {exceeded ? <StatusBadge label={LIMIT_STATE.exceeded[exceeded]} tone={exceeded === "legal" || flagged ? "destructive" : "warning"} /> : null}
          </span>
          <span className="text-muted-foreground">{line.rawMaterial.functionDesc}</span>
        </span>
      </TableCell>
      <TableCell>{line.rawMaterial.inciName}</TableCell>
      <TableCell className="text-right">
        <span className="inline-flex items-center justify-end gap-2 tabular-nums">
          {line.qsFlag ? <StatusBadge label="q.s." tone="info" /> : null}
          {share === null ? <span aria-label="brak – pozostałe składniki przekraczają 100 %">–</span> : thousandthsText(format, share)}
        </span>
      </TableCell>
      {actions ? (
        <TableCell className="w-12 text-right">
          <Menu label={`Akcje: ${name} w fazie ${phaseLabel(phase.phaseLetterCode)}`} items={items} />
        </TableCell>
      ) : null}
    </TableRow>
  );
}

export interface CompositionTableProps {
  composition: Composition;
  /** The ingredients over a limit (lowercase INCI) with the kind exceeded. */
  marks: ReadonlyMap<string, LimitKind>;
  /** The ingredients that carry the compliance flag (`flaggedInci`). */
  flagged: ReadonlySet<string>;
  actions?: CompositionActions;
  /** The formula number and the version's name, such as "KN-07 v3 A" (US-06). */
  name: string;
}

export function CompositionTable({ composition, name, marks, flagged, actions }: CompositionTableProps) {
  const columns = actions ? 4 : 3;
  return (
    <Table aria-label={`Skład receptury ${name}`}>
      <TableHeader>
        <TableRow>
          <TableHead>Surowiec</TableHead>
          <TableHead>INCI</TableHead>
          <TableHead className="text-right">Udział % w/w</TableHead>
          {actions ? (
            <TableHead className="w-12">
              <span className="sr-only">Akcje</span>
            </TableHead>
          ) : null}
        </TableRow>
      </TableHeader>
      {composition.phases.map((phase) => (
        <TableBody key={phase.id}>
          <TableRow className="bg-muted/50 hover:bg-muted/50">
            <TableHead scope="rowgroup" colSpan={actions ? 2 : columns} className="font-medium text-foreground">
              {phaseName(phase)}
            </TableHead>
            {actions ? (
              <TableCell colSpan={2} className="text-right">
                <span className="inline-flex items-center gap-1">
                  <Button variant="ghost" size="sm" onClick={() => actions.addLine(phase)} aria-label={`Dodaj surowiec do fazy ${phaseLabel(phase.phaseLetterCode)}`}>
                    <PlusIcon data-icon="inline-start" aria-hidden />
                    Dodaj surowiec
                  </Button>
                  <Menu
                    label={`Akcje: faza ${phaseLabel(phase.phaseLetterCode)}`}
                    items={[
                      { label: "Zmień opis", icon: <PencilIcon />, onSelect: () => actions.describePhase(phase) },
                      ...(composition.phases.length > 1
                        ? (["separator", { label: "Usuń fazę", icon: <Trash2Icon />, onSelect: () => actions.removePhase(phase), destructive: true }] as const)
                        : []),
                    ]}
                  />
                </span>
              </TableCell>
            ) : null}
          </TableRow>
          {phase.lines.map((line, index) => (
            <LineRow key={line.id} line={line} phase={phase} index={index} exceeded={exceededKindOf(marks, line.rawMaterial.inciName)}
              flagged={isFlagged(flagged, line.rawMaterial.inciName)}
              actions={actions}
            />
          ))}
          {phase.lines.length === 0 ? (
            <TableRow>
              <TableCell colSpan={columns} className="text-muted-foreground">
                Faza nie ma jeszcze surowców.
              </TableCell>
            </TableRow>
          ) : null}
        </TableBody>
      ))}
    </Table>
  );
}
