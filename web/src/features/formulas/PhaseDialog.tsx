import { useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { type Phase, PhaseInputSchema, phaseLabel } from "@/domain/composition";
import { focusSummary, useDiscardGuard } from "./dialog-form";
import { ErrorSummary, FieldMessage } from "./FieldMessage";

// The description of a phase (US-03 US4; FR-07): "wodna", "olejowa", "zimna – konserwant". A new
// phase D or E opens this dialog right after it is added, with an empty description. A failed save
// shows the error summary and moves the focus to it (UX-FORM-02); a dialog with a change asks before
// dropping it and does not close on a click outside it (UX-FORM-10).

export function PhaseDialog({ phase, onSave, onClose }: { phase: Phase | null; onSave: (description: string) => Promise<boolean>; onClose: () => void }) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);

  // A newly opened phase starts from its own description (state derived while rendering).
  const [shown, setShown] = useState(phase);
  if (phase !== shown) {
    setShown(phase);
    setDescription(phase?.phaseDesc ?? "");
    setError(undefined);
    setPending(false);
  }

  const dirty = phase !== null && description !== phase.phaseDesc;
  const guard = useDiscardGuard(dirty, onClose);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const result = PhaseInputSchema.safeParse({ phaseDesc: description });
    if (!result.success) {
      setError(result.error.issues[0]?.message);
      focusSummary(`${id}-summary`);
      return;
    }
    setPending(true);
    const saved = await onSave(result.data.phaseDesc);
    setPending(false);
    if (saved) onClose();
  }

  return (
    <>
      <Dialog open={phase !== null} onOpenChange={(open) => (open ? undefined : guard.requestClose())} disablePointerDismissal={dirty}>
        {/* "Anuluj" closes the dialog; the catalogue's close button has an English label (reported to core). */}
        <DialogContent className="sm:max-w-md" showCloseButton={false} initialFocus={inputRef}>
          <form onSubmit={submit} noValidate className="grid gap-6">
            <DialogHeader>
              <DialogTitle>Opis fazy {phase ? phaseLabel(phase.phaseLetterCode) : ""}</DialogTitle>
              <DialogDescription>Opis mówi, jak faza jest przygotowywana. Litera fazy się nie zmienia.</DialogDescription>
            </DialogHeader>
            <ErrorSummary id={`${id}-summary`} items={error ? [{ target: `${id}-description`, message: error }] : []} />
            <Field data-invalid={error ? true : undefined}>
              <FieldLabel htmlFor={`${id}-description`}>Opis</FieldLabel>
              <FieldDescription id={`${id}-hint`}>Np. wodna, olejowa, zimna – konserwant. Najwyżej 60 znaków.</FieldDescription>
              <FieldMessage id={`${id}-error`} error={error} />
              <Input
                id={`${id}-description`}
                ref={inputRef}
                className="max-w-sm"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                aria-invalid={error ? true : undefined}
                aria-describedby={`${id}-hint${error ? ` ${id}-error` : ""}`}
              />
            </Field>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={guard.requestClose}>
                Anuluj
              </Button>
              <Button type="submit" disabled={pending} aria-busy={pending || undefined}>
                {pending ? <Spinner data-icon="inline-start" aria-hidden /> : null}
                Zapisz opis
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      {guard.question}
    </>
  );
}
