import { SearchIcon } from "lucide-react";
import { type Ref, useMemo, useState } from "react";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { ScrollArea } from "@/components/ui/scroll-area";
import { LoadingState } from "@/components/blocks/states";
import { FieldMessage } from "./FieldMessage";

// The raw material of a line, picked by searching its code, trade name or INCI (FR-08, FR-04): a
// search field over the matching raw materials as one radio group. The catalogue has no combobox
// yet (requested from ai-factory-core; specs/014-formula-editor research R7). An error marks the
// label and the message only, not the options (they are choices, not the problem).

export interface PickableRawMaterial {
  id: string;
  rawMaterialCode: string;
  tradeName: string;
  inciName: string;
  functionDesc: string;
}

const matches = (rawMaterial: PickableRawMaterial, query: string) => {
  const q = query.trim().toLowerCase();
  return q === "" || [rawMaterial.rawMaterialCode, rawMaterial.tradeName, rawMaterial.inciName].some((text) => text.toLowerCase().includes(q));
};

export function RawMaterialPicker({
  id,
  rawMaterials,
  state = "ready",
  value,
  onChange,
  error,
  searchRef,
}: {
  /** The id of the search field (the error summary focuses it). */
  id: string;
  /** The raw materials that may be picked (active ones, plus the edited line's own). */
  rawMaterials: PickableRawMaterial[];
  /** Loading shows skeletons (UX-STATE-03); failed shows no list (the dialog explains it, UX-STATE-04). */
  state?: "loading" | "failed" | "ready";
  value: string;
  /** The picked raw material's id. */
  onChange: (id: string) => void;
  error?: string;
  /** The search field, for the dialog's initial focus. */
  searchRef?: Ref<HTMLInputElement>;
}) {
  const [query, setQuery] = useState("");
  const shown = useMemo(() => rawMaterials.filter((r) => matches(r, query) || r.id === value), [rawMaterials, query, value]);
  return (
    <Field>
      <FieldLabel id={`${id}-label`} htmlFor={id} className={error ? "text-destructive" : undefined}>
        Surowiec
      </FieldLabel>
      {/* U+2011 keeps the example code on one line. */}
      <FieldDescription id={`${id}-hint`}>Szukaj po kodzie, nazwie handlowej lub INCI, np. „S‑002” albo „glycerin”. Lista zawiera tylko surowce aktywne.</FieldDescription>
      <FieldMessage id={`${id}-error`} error={error} />
      <InputGroup className="max-w-sm">
        <InputGroupAddon>
          <SearchIcon aria-hidden />
        </InputGroupAddon>
        <InputGroupInput
          id={id}
          ref={searchRef}
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={`${id}-hint${error ? ` ${id}-error` : ""}`}
          aria-controls={state === "ready" && shown.length > 0 ? `${id}-list` : undefined}
        />
      </InputGroup>
      <ScrollArea className="h-56 rounded-md border">
        {state === "loading" ? (
          <LoadingState rows={4} label="Wczytywanie surowców" />
        ) : state === "failed" ? (
          <p className="p-3 text-muted-foreground">Lista surowców jest niedostępna.</p>
        ) : shown.length === 0 ? (
          <p className="p-3 text-muted-foreground">Żaden aktywny surowiec nie pasuje do „{query.trim()}”.</p>
        ) : (
          <RadioGroup
            id={`${id}-list`}
            aria-labelledby={`${id}-label`}
            aria-describedby={error ? `${id}-error` : undefined}
            value={value}
            onValueChange={(picked) => onChange(String(picked))}
            className="gap-0 p-1"
          >
            {shown.map((rawMaterial) => (
              <Field key={rawMaterial.id} orientation="horizontal" className="rounded-sm px-2 py-1.5 hover:bg-muted">
                <RadioGroupItem value={rawMaterial.id} id={`${id}-${rawMaterial.rawMaterialCode}`} />
                <FieldLabel htmlFor={`${id}-${rawMaterial.rawMaterialCode}`} className="grid gap-0 font-normal">
                  <span>
                    <span className="font-mono font-medium">{rawMaterial.rawMaterialCode}</span> {rawMaterial.tradeName}
                  </span>
                  <span className="text-muted-foreground">
                    {rawMaterial.inciName} · {rawMaterial.functionDesc}
                  </span>
                </FieldLabel>
              </Field>
            ))}
          </RadioGroup>
        )}
      </ScrollArea>
    </Field>
  );
}
