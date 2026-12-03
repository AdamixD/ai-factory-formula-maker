import { useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldContent, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { isWater, type Line, type LineInput, LineInputSchema, type Phase, type PhaseLetter, parseShare } from "@/domain/composition";
import { phaseName } from "./labels";
import { type PickableRawMaterial, RawMaterialPicker } from "./RawMaterialPicker";

// Add a line to a phase or change one (US-03 US1, US2; FR-08, FR-09, BR-02, BR-03, BR-24): the
// phase, the raw material, the share (a comma or a dot) and, for water only, q.s. Validated when
// saved with the domain's schema; the mock's refusals show at their field (UX-FORM-01, UX-FORM-03).
// The catalogue has no dialog form yet (requested from ai-factory-core; research.md R7).

export type LineDialogMode = { kind: "add"; phase: Phase } | { kind: "edit"; phase: Phase; line: Line; computedShare: number | null };

type FieldName = "phase" | "rawMaterialCode" | "share" | "qs";
export type FieldErrors = Partial<Record<FieldName, string>>;

const shareText = (share: number | null) => (share === null ? "" : String(share).replace(".", ","));

interface Values {
  phase: PhaseLetter;
  rawMaterialCode: string;
  share: string;
  qs: boolean;
}

function initial(mode: LineDialogMode): Values {
  if (mode.kind === "add") return { phase: mode.phase.letter, rawMaterialCode: "", share: "", qs: false };
  const { line } = mode;
  return { phase: mode.phase.letter, rawMaterialCode: line.rawMaterial.code, share: shareText(line.qs ? mode.computedShare : line.share), qs: line.qs };
}

/** The input the values describe, or the errors to show at the fields. */
function validate(values: Values): { input: LineInput } | { errors: FieldErrors } {
  if (!values.rawMaterialCode) return { errors: { rawMaterialCode: "Wybierz surowiec z listy" } };
  const share = values.qs ? null : parseShare(values.share);
  const result = LineInputSchema.safeParse({ phase: values.phase, rawMaterialCode: values.rawMaterialCode, share, qs: values.qs });
  if (result.success) return { input: result.data };
  const errors: FieldErrors = {};
  for (const issue of result.error.issues) {
    const field = issue.path[0] as FieldName | undefined;
    if (field && !errors[field]) errors[field] = field === "share" && Number.isNaN(share) ? "Podaj udział jako liczbę, np. 2,5" : issue.message;
  }
  return { errors };
}

export function LineDialog({
  mode,
  phases,
  rawMaterials,
  onSave,
  onClose,
}: {
  mode: LineDialogMode | null;
  phases: Phase[];
  /** Active raw materials, plus the edited line's own when it is inactive. */
  rawMaterials: PickableRawMaterial[];
  /** Saves the line; resolves the refusals to show at the fields, or nothing when it was saved. */
  onSave: (input: LineInput) => Promise<FieldErrors | undefined>;
  onClose: () => void;
}) {
  const id = useId();
  const searchRef = useRef<HTMLInputElement>(null);
  const shareRef = useRef<HTMLInputElement>(null);
  const [values, setValues] = useState<Values | null>(mode ? initial(mode) : null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [pending, setPending] = useState(false);

  // A newly opened dialog starts from its mode's values (state derived while rendering).
  const [shown, setShown] = useState(mode);
  if (mode !== shown) {
    setShown(mode);
    setValues(mode ? initial(mode) : null);
    setErrors({});
    setPending(false);
  }

  const set = (patch: Partial<Values>) => setValues((current) => (current ? { ...current, ...patch } : current));
  const picked = rawMaterials.find((r) => r.code === values?.rawMaterialCode);
  const water = picked ? isWater(picked) : false;
  const options = mode?.kind === "edit" && !rawMaterials.some((r) => r.code === mode.line.rawMaterial.code) ? [mode.line.rawMaterial, ...rawMaterials] : rawMaterials;

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!values) return;
    const result = validate({ ...values, qs: values.qs && water });
    if ("errors" in result) {
      setErrors(result.errors);
      return;
    }
    setPending(true);
    const refusals = await onSave(result.input);
    setPending(false);
    if (refusals) setErrors(refusals);
  }

  const title = mode?.kind === "edit" ? `Zmień ${mode.line.rawMaterial.code} ${mode.line.rawMaterial.tradeName}` : `Dodaj surowiec do fazy ${mode?.phase.letter ?? ""}`;

  return (
    <Dialog open={mode !== null} onOpenChange={(open) => (open ? undefined : onClose())}>
      {/* "Anuluj" closes the dialog; the catalogue's close button has an English label (reported to core). */}
      <DialogContent className="sm:max-w-lg" showCloseButton={false} initialFocus={mode?.kind === "edit" && !mode.line.qs ? shareRef : searchRef}>
        <form onSubmit={submit} noValidate className="grid gap-6">
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>Zmiana zapisze się od razu, a suma przeliczy się po zapisie.</DialogDescription>
          </DialogHeader>
          {values ? (
            <div className="grid gap-5">
              <Field data-invalid={errors.phase ? true : undefined}>
                <FieldLabel htmlFor={`${id}-phase`}>Faza</FieldLabel>
                {errors.phase ? <FieldError role={undefined}>{errors.phase}</FieldError> : null}
                <Select
                  items={phases.map((p) => ({ value: p.letter, label: phaseName(p) }))}
                  value={values.phase}
                  onValueChange={(value) => set({ phase: (value ?? values.phase) as PhaseLetter })}
                >
                  <SelectTrigger id={`${id}-phase`} className="w-full max-w-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {phases.map((p) => (
                      <SelectItem key={p.letter} value={p.letter}>
                        {phaseName(p)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <RawMaterialPicker rawMaterials={options} value={values.rawMaterialCode} onChange={(code) => set({ rawMaterialCode: code })} error={errors.rawMaterialCode} searchRef={searchRef} />
              {water ? (
                <Field orientation="horizontal" data-invalid={errors.qs ? true : undefined}>
                  <Checkbox
                    id={`${id}-qs`}
                    checked={values.qs}
                    onCheckedChange={(checked) =>
                      set(checked ? { qs: true } : { qs: false, share: values.share || (mode?.kind === "edit" ? shareText(mode.computedShare) : "") })
                    }
                    aria-invalid={errors.qs ? true : undefined}
                    aria-describedby={`${id}-qs-hint${errors.qs ? ` ${id}-qs-error` : ""}`}
                  />
                  <FieldContent>
                    <FieldLabel htmlFor={`${id}-qs`} className="font-normal">
                      q.s. – woda uzupełnia recepturę do 100 %
                    </FieldLabel>
                    <FieldDescription id={`${id}-qs-hint`}>Tylko jedna linia wody w recepturze może być q.s.</FieldDescription>
                    {errors.qs ? (
                      <FieldError id={`${id}-qs-error`} role={undefined}>
                        {errors.qs}
                      </FieldError>
                    ) : null}
                  </FieldContent>
                </Field>
              ) : null}
              {water && values.qs ? null : (
                <Field data-invalid={errors.share ? true : undefined}>
                  <FieldLabel htmlFor={`${id}-share`}>Udział % w/w</FieldLabel>
                  <FieldDescription id={`${id}-share-hint`}>Najwyżej 3 miejsca po przecinku, np. 0,5 albo 72,23.</FieldDescription>
                  {errors.share ? (
                    <FieldError id={`${id}-share-error`} role={undefined}>
                      {errors.share}
                    </FieldError>
                  ) : null}
                  <Input
                    id={`${id}-share`}
                    ref={shareRef}
                    inputMode="decimal"
                    className="max-w-32"
                    value={values.share}
                    onChange={(event) => set({ share: event.target.value })}
                    aria-invalid={errors.share ? true : undefined}
                    aria-describedby={`${id}-share-hint${errors.share ? ` ${id}-share-error` : ""}`}
                  />
                </Field>
              )}
            </div>
          ) : null}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Anuluj
            </Button>
            <Button type="submit" disabled={pending} aria-busy={pending || undefined}>
              {pending ? <Spinner data-icon="inline-start" aria-hidden /> : null}
              {mode?.kind === "edit" ? "Zapisz linię" : "Dodaj surowiec"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
