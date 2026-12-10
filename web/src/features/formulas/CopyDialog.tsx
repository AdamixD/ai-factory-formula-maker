import { CircleAlertIcon } from "lucide-react";
import { useId, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { FormulaInputSchema } from "@/domain/formula";
import { focusSummary, useDiscardGuard } from "./dialog-form";
import { ErrorSummary, FieldMessage, type SummaryItem } from "./FieldMessage";

// "Kopiuj recepturę" (US-09; FR-22; spec Clarification 4, specs/034-copy-take-over-discard research
// R7): the version shown becomes a new formula with draft v1 A of the copier. The number and the
// name follow the rules and messages of "Nowa receptura"; a number in use or reserved by a
// discarded formula is refused at its field (BR-12). The dialog behaves as the editor's dialog
// forms (UX-FORM-02, UX-FORM-10).

const CopyInputSchema = FormulaInputSchema.pick({ formulaNum: true, formulaName: true });

/** The dialog's fields by the API's (contract FormulaInput). */
const FIELDS: Record<string, Fields> = { formulaNum: "number", formulaName: "name" };
type Fields = "number" | "name";

export interface CopyRequest {
  /** The source as the dialog names it: "KN-07 v3 B". */
  source: string;
  /** The prefilled name: "Kopia – <name>". */
  name: string;
  /**
   * Resolves `opened` when the copy was made: the dialog closes and then calls it, so the guard of
   * typed values no longer holds the page; otherwise the refusal and its field.
   */
  onCopy: (input: { number: string; name: string }) => Promise<{ opened: () => void } | { field?: string; message: string }>;
}

export function CopyDialog({ request, onClose }: { request: CopyRequest | null; onClose: () => void }) {
  const id = useId();
  const numberRef = useRef<HTMLInputElement>(null);
  const [number, setNumber] = useState("");
  const [name, setName] = useState("");
  const [errors, setErrors] = useState<Partial<Record<Fields, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  // A newly opened request starts empty with its prefilled name (state derived while rendering).
  const [shown, setShown] = useState(request);
  if (request !== shown) {
    setShown(request);
    setNumber("");
    setName(request?.name ?? "");
    setErrors({});
    setFormError(null);
    setPending(false);
  }

  const dirty = request !== null && (number !== "" || name !== request.name);
  const guard = useDiscardGuard(dirty, onClose);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!request) return;
    setFormError(null);
    const result = CopyInputSchema.safeParse({ formulaNum: number, formulaName: name });
    if (!result.success) {
      const found: Partial<Record<Fields, string>> = {};
      for (const issue of result.error.issues) {
        const field = FIELDS[String(issue.path[0])];
        if (field) found[field] ??= issue.message;
      }
      setErrors(found);
      focusSummary(`${id}-summary`);
      return;
    }
    setErrors({});
    setPending(true);
    const answer = await request.onCopy({ number: result.data.formulaNum, name: result.data.formulaName });
    setPending(false);
    if ("opened" in answer) {
      flushSync(onClose);
      answer.opened();
      return;
    }
    const refusal = answer;
    if (refusal.field === "number" || refusal.field === "name") setErrors({ [refusal.field]: refusal.message });
    else setFormError(refusal.message);
    focusSummary(`${id}-summary`);
  }

  const items: SummaryItem[] = (["number", "name"] as const).flatMap((field) => (errors[field] ? [{ target: `${id}-${field}`, message: errors[field] }] : []));
  const describedBy = (field: Fields) => `${id}-${field}-hint${errors[field] ? ` ${id}-${field}-error` : ""}`;

  return (
    <>
      <Dialog open={request !== null} onOpenChange={(open) => (open ? undefined : guard.requestClose())} disablePointerDismissal={dirty}>
        <DialogContent className="sm:max-w-lg" showCloseButton={false} initialFocus={numberRef}>
          <form onSubmit={submit} noValidate className="grid gap-6">
            <DialogHeader>
              <DialogTitle>Kopiuj recepturę</DialogTitle>
              <DialogDescription>
                Powstanie nowa receptura z Twoim szkicem v1 A: typ produktu, fazy i surowce jak w kopiowanej wersji. Prośby o odstępstwo i potwierdzenia ostrzeżeń nie
                przechodzą do kopii.
              </DialogDescription>
              <p>
                Kopia: <span className="font-medium">{request?.source}</span>
              </p>
            </DialogHeader>
            <ErrorSummary id={`${id}-summary`} items={items} />
            {formError ? (
              <Alert variant="destructive">
                <CircleAlertIcon />
                <AlertTitle>Nie można skopiować receptury</AlertTitle>
                <AlertDescription>{formError}</AlertDescription>
              </Alert>
            ) : null}
            <Field data-invalid={errors.number ? true : undefined}>
              <FieldLabel htmlFor={`${id}-number`}>Numer nowej receptury</FieldLabel>
              <FieldDescription id={`${id}-number-hint`}>Litery, myślnik i cyfry, np. KN-08. Numeru nie można później zmienić.</FieldDescription>
              <FieldMessage id={`${id}-number-error`} error={errors.number} />
              <Input
                id={`${id}-number`}
                ref={numberRef}
                className="max-w-40"
                value={number}
                onChange={(event) => setNumber(event.target.value)}
                aria-invalid={errors.number ? true : undefined}
                aria-describedby={describedBy("number")}
              />
            </Field>
            <Field data-invalid={errors.name ? true : undefined}>
              <FieldLabel htmlFor={`${id}-name`}>Nazwa</FieldLabel>
              <FieldDescription id={`${id}-name-hint`}>Najwyżej 120 znaków.</FieldDescription>
              <FieldMessage id={`${id}-name-error`} error={errors.name} />
              <Input
                id={`${id}-name`}
                value={name}
                onChange={(event) => setName(event.target.value)}
                aria-invalid={errors.name ? true : undefined}
                aria-describedby={describedBy("name")}
              />
            </Field>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={guard.requestClose}>
                Anuluj
              </Button>
              <Button type="submit" disabled={pending} aria-busy={pending || undefined}>
                {pending ? <Spinner data-icon="inline-start" aria-hidden /> : null}
                Kopiuj recepturę
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      {guard.question}
    </>
  );
}
