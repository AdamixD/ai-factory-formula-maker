import { useId, useRef, useState } from "react";
import { Alert, AlertAction, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldContent, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { type FormulaLine, type FormulaLineInput, FormulaLineInputSchema, isWater, type Phase, type PhaseLetter, phaseLabel } from "@/domain/composition";
import { decimalText } from "@/domain/decimal";
import { focusSummary, useDiscardGuard } from "./dialog-form";
import { ErrorSummary, FieldMessage, type SummaryItem } from "./FieldMessage";
import { phaseName } from "./labels";
import { type PickableRawMaterial, RawMaterialPicker } from "./RawMaterialPicker";

// Add a line to a phase or change one (US-03 US1, US2; FR-08, FR-09, BR-02, BR-03, BR-24): the
// phase, the raw material, the share (a comma or a dot) and, for water only, q.s. Every field is
// validated when saved, each error shows at its field and in a summary that takes the focus; the
// mock's refusals show at their field (UX-FORM-01, UX-FORM-02, UX-FORM-03). A dialog with changes
// asks before its changes are dropped and does not close on a click outside it (UX-FORM-10). The
// catalogue has no dialog form yet (requested from ai-factory-core; research.md R7).

export type LineDialogMode = { kind: "add"; phase: Phase } | { kind: "edit"; phase: Phase; line: FormulaLine };

type FieldName = "phase" | "rawMaterialId" | "share" | "qs";
export type FieldErrors = Partial<Record<FieldName, string>>;

/** The raw materials a line may pick, or why there are none. */
export type RawMaterialChoice = { status: "loading" } | { status: "failed"; retry: () => void } | { status: "ready"; rawMaterials: PickableRawMaterial[] };

/** A share as the author types it: "72,25" (no fixed decimals); a q.s. line shows its computed share. */
const shareInputText = (share: string | null) => (share === null ? "" : share.replace(".", ","));

interface Values {
  phase: PhaseLetter;
  rawMaterialId: string;
  share: string;
  qs: boolean;
}

function initial(mode: LineDialogMode): Values {
  if (mode.kind === "add") return { phase: mode.phase.phaseLetterCode, rawMaterialId: "", share: "", qs: false };
  const { line } = mode;
  return { phase: mode.phase.phaseLetterCode, rawMaterialId: line.rawMaterial.id, share: shareInputText(line.lineSharePct), qs: line.qsFlag };
}

/** The API's fields by the dialog's (contract FormulaLineInput). */
const FIELDS: Record<string, FieldName> = { phaseLetterCode: "phase", rawMaterialId: "rawMaterialId", lineSharePct: "share", qsFlag: "qs" };

/** The input the values describe, or every field's error, by the domain's rules (UX-FORM-02). */
function validate(values: Values): { input: FormulaLineInput } | { errors: FieldErrors } {
  const typed = decimalText(values.share);
  const share = values.qs || typed === "" ? null : typed;
  const result = FormulaLineInputSchema.safeParse({ phaseLetterCode: values.phase, rawMaterialId: values.rawMaterialId, lineSharePct: share, qsFlag: values.qs });
  if (result.success) return { input: result.data };
  const errors: FieldErrors = {};
  for (const issue of result.error.issues) {
    const field = FIELDS[String(issue.path[0])];
    if (!field || errors[field]) continue;
    if (field === "rawMaterialId") errors.rawMaterialId = "Wybierz surowiec z listy";
    else if (field === "share" && share !== null && !/^\d+(\.\d+)?$/.test(share)) errors.share = "Podaj udział jako liczbę, np. 2,5";
    else errors[field] = issue.message;
  }
  return { errors };
}

export function LineDialog({
  mode,
  phases,
  choice,
  onSave,
  onClose,
}: {
  mode: LineDialogMode | null;
  phases: Phase[];
  /** The active raw materials of the catalogue. */
  choice: RawMaterialChoice;
  /** Saves the line; resolves the refusals to show at the fields, or nothing when it was saved. */
  onSave: (input: FormulaLineInput) => Promise<FieldErrors | undefined>;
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
  const active = choice.status === "ready" ? choice.rawMaterials : [];
  // The edited line's own raw material stays pickable when it is inactive (FR-04).
  const options = mode?.kind === "edit" && !active.some((r) => r.id === mode.line.rawMaterial.id) ? [mode.line.rawMaterial, ...active] : active;
  const picked = options.find((r) => r.id === values?.rawMaterialId);
  const water = picked ? isWater(picked) : false;
  const dirty = mode !== null && values !== null && JSON.stringify(values) !== JSON.stringify(initial(mode));
  const guard = useDiscardGuard(dirty, onClose);

  const ids = { phase: `${id}-phase`, rawMaterialId: `${id}-raw-material-search`, share: `${id}-share`, qs: `${id}-qs` };
  const summary: SummaryItem[] = (["phase", "rawMaterialId", "qs", "share"] as const).flatMap((field) => {
    const message = errors[field];
    return message ? [{ target: ids[field], message }] : [];
  });

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!values) return;
    const result = validate({ ...values, qs: values.qs && water });
    if ("errors" in result) {
      setErrors(result.errors);
      focusSummary(`${id}-summary`);
      return;
    }
    setPending(true);
    const refusals = await onSave(result.input);
    setPending(false);
    if (refusals) {
      setErrors(refusals);
      focusSummary(`${id}-summary`);
    }
  }

  const title = mode?.kind === "edit" ? `Zmień ${mode.line.rawMaterial.rawMaterialCode} ${mode.line.rawMaterial.tradeName}` : `Dodaj surowiec do fazy ${mode ? phaseLabel(mode.phase.phaseLetterCode) : ""}`;

  return (
    <>
      <Dialog open={mode !== null} onOpenChange={(open) => (open ? undefined : guard.requestClose())} disablePointerDismissal={dirty}>
        {/* "Anuluj" closes the dialog; the catalogue's close button has an English label (reported to core). */}
        <DialogContent className="sm:max-w-lg" showCloseButton={false} initialFocus={mode?.kind === "edit" && !mode.line.qsFlag ? shareRef : searchRef}>
          <form onSubmit={submit} noValidate className="grid gap-6">
            <DialogHeader>
              <DialogTitle>{title}</DialogTitle>
              <DialogDescription>Zmiana zapisze się od razu, a suma przeliczy się po zapisie.</DialogDescription>
            </DialogHeader>
            <ErrorSummary id={`${id}-summary`} items={summary} />
            {values ? (
              <div className="grid gap-5">
                <Field>
                  <FieldLabel htmlFor={ids.phase}>Faza</FieldLabel>
                  <FieldMessage id={`${ids.phase}-error`} error={errors.phase} />
                  <Select
                    items={phases.map((p) => ({ value: p.phaseLetterCode, label: phaseName(p) }))}
                    value={values.phase}
                    onValueChange={(value) => set({ phase: (value ?? values.phase) as PhaseLetter })}
                  >
                    <SelectTrigger
                      id={ids.phase}
                      className="w-full max-w-sm"
                      aria-invalid={errors.phase ? true : undefined}
                      aria-describedby={errors.phase ? `${ids.phase}-error` : undefined}
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {phases.map((p) => (
                        <SelectItem key={p.id} value={p.phaseLetterCode}>
                          {phaseName(p)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
                {choice.status === "failed" ? (
                  <Alert variant="destructive">
                    <AlertDescription>Nie udało się wczytać katalogu surowców.</AlertDescription>
                    <AlertAction>
                      <Button type="button" variant="outline" size="sm" onClick={choice.retry}>
                        Spróbuj ponownie
                      </Button>
                    </AlertAction>
                  </Alert>
                ) : null}
                <RawMaterialPicker
                  id={ids.rawMaterialId}
                  rawMaterials={options}
                  state={choice.status}
                  value={values.rawMaterialId}
                  onChange={(picked) => set({ rawMaterialId: picked })}
                  error={errors.rawMaterialId}
                  searchRef={searchRef}
                />
                {water ? (
                  <Field orientation="horizontal">
                    <Checkbox
                      id={ids.qs}
                      checked={values.qs}
                      onCheckedChange={(checked) =>
                        set(checked ? { qs: true } : { qs: false, share: values.share || (mode?.kind === "edit" ? shareInputText(mode.line.lineSharePct) : "") })
                      }
                      aria-invalid={errors.qs ? true : undefined}
                      aria-describedby={`${ids.qs}-hint${errors.qs ? ` ${ids.qs}-error` : ""}`}
                    />
                    <FieldContent>
                      <FieldLabel htmlFor={ids.qs} className="font-normal">
                        q.s. – woda uzupełnia recepturę do 100 %
                      </FieldLabel>
                      <FieldDescription id={`${ids.qs}-hint`}>Tylko jedna linia wody w recepturze może być q.s.</FieldDescription>
                      <FieldMessage id={`${ids.qs}-error`} error={errors.qs} />
                    </FieldContent>
                  </Field>
                ) : null}
                {water && values.qs ? null : (
                  <Field data-invalid={errors.share ? true : undefined}>
                    <FieldLabel htmlFor={ids.share}>Udział % w/w</FieldLabel>
                    <FieldDescription id={`${ids.share}-hint`}>Najwyżej 3 miejsca po przecinku, np. 0,5 albo 72,23.</FieldDescription>
                    <FieldMessage id={`${ids.share}-error`} error={errors.share} />
                    <Input
                      id={ids.share}
                      ref={shareRef}
                      inputMode="decimal"
                      className="max-w-32"
                      value={values.share}
                      onChange={(event) => set({ share: event.target.value })}
                      aria-invalid={errors.share ? true : undefined}
                      aria-describedby={`${ids.share}-hint${errors.share ? ` ${ids.share}-error` : ""}`}
                    />
                  </Field>
                )}
              </div>
            ) : null}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={guard.requestClose}>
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
      {guard.question}
    </>
  );
}
