import { useId, useState } from "react";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { BATCH_UNITS, type BatchUnit, batchOfParam, batchParam, DEFAULT_BATCH, parseBatchSize } from "@/domain/batch";
import { FieldMessage } from "./FieldMessage";

// The batch size of "Partia" (US-07; FR-17; specs/018-batch-scaling research R4, R5) and of the
// formula sheet (US-08; specs/037-formula-sheet-marketing-view research R6): the field with its
// quick choices.

/** The pilot and the production batch (SRC-04@v1 §Ustalenia). */
const QUICK = [batchParam("5", "kg"), batchParam("250", "kg")];

export function SizeField({ value, onChange }: { value: string; onChange: (param: string) => void }) {
  const id = useId();
  const current = batchOfParam(value) ?? DEFAULT_BATCH;
  // The field keeps its own text while it is invalid; the table keeps the last valid size. A valid
  // draft that no longer matches the address (Back, a quick choice) gives way to the address.
  const [draft, setDraft] = useState<{ text: string; unit: BatchUnit }>({ text: current.text, unit: current.unit });
  const parsedDraft = parseBatchSize(draft.text, draft.unit);
  const shown = parsedDraft.ok && batchParam(draft.text, draft.unit) !== value ? { text: current.text, unit: current.unit } : draft;
  const parsed = parseBatchSize(shown.text, shown.unit);
  const error = parsed.ok ? undefined : parsed.message;

  function change(text: string, unit: BatchUnit) {
    setDraft({ text, unit });
    const next = parseBatchSize(text, unit);
    if (next.ok && batchParam(text, unit) !== value) onChange(batchParam(text, unit));
  }

  return (
      <Field data-invalid={error ? true : undefined}>
        <FieldLabel htmlFor={`${id}-size`}>Wielkość partii</FieldLabel>
        <FieldDescription id={`${id}-hint`}>Od 1 g do 1 000 kg; w kg do 3 miejsc po przecinku.</FieldDescription>
        <FieldMessage id={`${id}-error`} error={error} />
        <div className="flex flex-wrap items-center gap-2">
          <Input
            id={`${id}-size`}
            inputMode="decimal"
            className="w-32"
            value={shown.text}
            onChange={(event) => change(event.target.value, shown.unit)}
            aria-invalid={error ? true : undefined}
            aria-describedby={`${id}-hint${error ? ` ${id}-error` : ""}`}
          />
          <Select items={BATCH_UNITS.map((u) => ({ value: u, label: u }))} value={shown.unit} onValueChange={(unit) => change(shown.text, unit as BatchUnit)}>
            <SelectTrigger className="w-20" aria-label="Jednostka wielkości partii">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {BATCH_UNITS.map((u) => (
                <SelectItem key={u} value={u}>
                  {u}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <ToggleGroup
            variant="outline"
            aria-label="Typowa wielkość partii"
            value={QUICK.includes(value) ? [value] : []}
            onValueChange={(pressed: string[]) => {
              const next = batchOfParam(pressed[0] ?? "");
              if (next) change(next.text, next.unit);
            }}
          >
            {QUICK.map((param) => (
              <ToggleGroupItem key={param} value={param}>
                {param.replace("kg", " kg")}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>
      </Field>
  );
}
