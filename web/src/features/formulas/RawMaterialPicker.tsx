import { SearchIcon } from "lucide-react";
import { type Ref, useId, useMemo, useState } from "react";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { ScrollArea } from "@/components/ui/scroll-area";

// The raw material of a line, picked by searching its code, trade name or INCI (FR-08, FR-04): a
// search field over the matching raw materials as one radio group. The catalogue has no combobox
// yet (requested from ai-factory-core; specs/014-formula-editor research R7).

export interface PickableRawMaterial {
  code: string;
  tradeName: string;
  inci: string;
  function: string;
}

const matches = (rawMaterial: PickableRawMaterial, query: string) => {
  const q = query.trim().toLowerCase();
  return q === "" || [rawMaterial.code, rawMaterial.tradeName, rawMaterial.inci].some((text) => text.toLowerCase().includes(q));
};

export function RawMaterialPicker({
  rawMaterials,
  value,
  onChange,
  error,
  searchRef,
}: {
  /** The raw materials that may be picked (active ones, plus the line's own). */
  rawMaterials: PickableRawMaterial[];
  value: string;
  onChange: (code: string) => void;
  error?: string;
  /** The search field, for the dialog's initial focus. */
  searchRef?: Ref<HTMLInputElement>;
}) {
  const id = useId();
  const [query, setQuery] = useState("");
  const shown = useMemo(() => rawMaterials.filter((r) => matches(r, query) || r.code === value), [rawMaterials, query, value]);
  return (
    <Field data-invalid={error ? true : undefined}>
      <FieldLabel id={`${id}-label`} htmlFor={`${id}-search`}>
        Surowiec
      </FieldLabel>
      <FieldDescription id={`${id}-hint`}>Szukaj po kodzie, nazwie handlowej lub INCI, np. „S-002” albo „glycerin”. Lista zawiera tylko surowce aktywne.</FieldDescription>
      {error ? (
        <FieldError id={`${id}-error`} role={undefined}>
          <span className="sr-only">Błąd: </span>
          {error}
        </FieldError>
      ) : null}
      <InputGroup className="max-w-sm">
        <InputGroupAddon>
          <SearchIcon aria-hidden />
        </InputGroupAddon>
        <InputGroupInput
          id={`${id}-search`}
          ref={searchRef}
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          aria-describedby={`${id}-hint`}
          aria-controls={`${id}-list`}
        />
      </InputGroup>
      <ScrollArea className="h-56 rounded-md border">
        {shown.length === 0 ? (
          <p className="p-3 text-muted-foreground">Żaden aktywny surowiec nie pasuje do „{query.trim()}”.</p>
        ) : (
          <RadioGroup
            id={`${id}-list`}
            aria-labelledby={`${id}-label`}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `${id}-error` : undefined}
            value={value}
            onValueChange={(code) => onChange(String(code))}
            className="gap-0 p-1"
          >
            {shown.map((rawMaterial) => (
              <Field key={rawMaterial.code} orientation="horizontal" className="rounded-sm px-2 py-1.5 hover:bg-muted">
                <RadioGroupItem value={rawMaterial.code} id={`${id}-${rawMaterial.code}`} />
                <FieldLabel htmlFor={`${id}-${rawMaterial.code}`} className="grid gap-0 font-normal">
                  <span>
                    <span className="font-medium">{rawMaterial.code}</span> {rawMaterial.tradeName}
                  </span>
                  <span className="text-muted-foreground">
                    {rawMaterial.inci} · {rawMaterial.function}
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
