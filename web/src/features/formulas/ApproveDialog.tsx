import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldLabel } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";

// The approval of a submitted version (US-05; FR-13, FR-29; spec Clarifications 3): every
// ingredient with a missing limit or a text condition gets its own tick box, and "Zatwierdź" is
// enabled only when all are ticked; a version without warnings is approved after this confirmation.

export interface ApproveRequest {
  version: number;
  /** The ingredients whose warnings the approver acknowledges, with the warning in words. */
  warnings: Array<{ inci: string; text: string }>;
  onApprove: (acknowledged: string[]) => Promise<boolean>;
}

export function ApproveDialog({ request, onClose }: { request: ApproveRequest | null; onClose: () => void }) {
  const id = useId();
  const [ticked, setTicked] = useState<ReadonlySet<string>>(new Set());
  const [pending, setPending] = useState(false);

  const [shown, setShown] = useState(request);
  if (request !== shown) {
    setShown(request);
    setTicked(new Set());
    setPending(false);
  }

  const warnings = request?.warnings ?? [];
  const complete = warnings.every((w) => ticked.has(w.inci));

  async function approve() {
    if (!request || !complete) return;
    setPending(true);
    const approved = await request.onApprove(warnings.map((w) => w.inci));
    setPending(false);
    if (approved) onClose();
  }

  const toggle = (inci: string, checked: boolean) =>
    setTicked((current) => {
      const next = new Set(current);
      if (checked) next.add(inci);
      else next.delete(inci);
      return next;
    });

  return (
    <Dialog open={request !== null} onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogContent className="sm:max-w-lg" showCloseButton={false}>
        <div className="grid gap-6">
          <DialogHeader>
            <DialogTitle>Zatwierdzić wersję v{request?.version}?</DialogTitle>
            <DialogDescription>
              {warnings.length > 0
                ? "Zatwierdzona wersja jest tylko do odczytu. Potwierdź każdy składnik, którego limitu nie da się sprawdzić liczbowo."
                : "Zatwierdzona wersja jest tylko do odczytu, a poprzednia zatwierdzona wersja zostanie zastąpiona."}
            </DialogDescription>
          </DialogHeader>
          {warnings.length > 0 ? (
            <fieldset className="grid gap-3" aria-describedby={`${id}-progress`}>
              <legend className="mb-2 font-medium">Ostrzeżenia do potwierdzenia</legend>
              {warnings.map((warning, index) => (
                <Field key={warning.inci} orientation="horizontal">
                  {/* Ids by position: an INCI name may hold spaces, which an id reference cannot. */}
                  <Checkbox id={`${id}-warning-${index}`} checked={ticked.has(warning.inci)} onCheckedChange={(checked) => toggle(warning.inci, checked)} />
                  <FieldLabel htmlFor={`${id}-warning-${index}`} className="font-normal">
                    <span>
                      <span className="font-medium">{warning.inci}</span> – {warning.text}
                    </span>
                  </FieldLabel>
                </Field>
              ))}
              <p id={`${id}-progress`} className="text-muted-foreground">
                Potwierdzono {ticked.size} z {warnings.length}.
              </p>
            </fieldset>
          ) : null}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Anuluj
            </Button>
            <Button type="button" disabled={!complete || pending} aria-busy={pending || undefined} onClick={() => void approve()}>
              {pending ? <Spinner data-icon="inline-start" aria-hidden /> : null}
              Zatwierdź wersję
            </Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
}
