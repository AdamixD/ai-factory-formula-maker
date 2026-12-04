import { CircleAlertIcon, InfoIcon } from "lucide-react";
import { useId, useState } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldLabel } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";

// The approval of a submitted version (US-05; FR-13, FR-29; spec Clarifications 3): every
// ingredient with a missing limit or a text condition gets its own tick box, and "Zatwierdź" is
// enabled only when all are ticked; a version without warnings is approved after this confirmation.
// A refusal shows in the dialog, which stays open (UX-ACT-03). It names the other variants of the
// version that the approval closes as not selected (US-06, Clarification 5).

export interface ApproveRequest {
  /** The version's name, such as "v3 B". */
  version: string;
  /** The other variants the approval closes as not selected, such as "v3 A (szkic)" (US-06, BR-25). */
  closes: string[];
  /** The ingredients whose warnings the approver acknowledges, with the warning in words. */
  warnings: Array<{ inci: string; text: string }>;
  /** Resolves null when it was approved (the dialog then closes), otherwise the refusal to show. */
  onApprove: (acknowledged: string[]) => Promise<string | null>;
}

export function ApproveDialog({ request, onClose }: { request: ApproveRequest | null; onClose: () => void }) {
  const id = useId();
  const [ticked, setTicked] = useState<ReadonlySet<string>>(new Set());
  const [pending, setPending] = useState(false);
  const [refusal, setRefusal] = useState<string | null>(null);

  const [shown, setShown] = useState(request);
  if (request !== shown) {
    setShown(request);
    setTicked(new Set());
    setPending(false);
    setRefusal(null);
  }

  const warnings = request?.warnings ?? [];
  const complete = warnings.every((w) => ticked.has(w.inci));

  async function approve() {
    if (!request || !complete) return;
    setPending(true);
    setRefusal(null);
    const refused = await request.onApprove(warnings.map((w) => w.inci));
    setPending(false);
    if (refused) setRefusal(refused);
    else onClose();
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
            <DialogTitle>Zatwierdzić wersję {request?.version}?</DialogTitle>
            <DialogDescription>
              Zatwierdzona wersja jest tylko do odczytu, a poprzednia zatwierdzona wersja zostanie zastąpiona.
              {warnings.length > 0 ? " Potwierdź każdy składnik, którego limitu nie da się sprawdzić liczbowo." : null}
            </DialogDescription>
          </DialogHeader>
          {request && request.closes.length > 0 ? (
            <Alert>
              <InfoIcon />
              <AlertTitle>Pozostałe warianty</AlertTitle>
              <AlertDescription>Zatwierdzenie zamknie jako niewybrane: {request.closes.join(", ")}.</AlertDescription>
            </Alert>
          ) : null}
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
          {refusal ? (
            <Alert variant="destructive">
              <CircleAlertIcon />
              <AlertTitle>Nie można zatwierdzić</AlertTitle>
              <AlertDescription>{refusal}</AlertDescription>
            </Alert>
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
