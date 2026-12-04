import { CircleAlertIcon } from "lucide-react";
import { useId, useState } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";

// "Nowy wariant" (US-06; FR-32; spec Clarification 2, specs/029-parallel-variants research R4): the
// new variant is a copy of the version in force, or, without one, of an open variant the person
// chooses. A refusal shows in the dialog, which stays open (UX-ACT-03).

export interface VariantRequest {
  /** The new variant's name, such as "v3 C". */
  name: string;
  /** What it may be copied from: one version in force, or the open variants. */
  sources: Array<{ key: string; label: string }>;
  /** The sources are open variants, so the person chooses one. */
  choose: boolean;
  /** Resolves null when it was created (the dialog then closes), otherwise the refusal to show. */
  onCreate: (from: string) => Promise<string | null>;
}

export function VariantDialog({ request, onClose }: { request: VariantRequest | null; onClose: () => void }) {
  const id = useId();
  const [from, setFrom] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [refusal, setRefusal] = useState<string | null>(null);

  // A newly opened request starts with its first source (state derived while rendering).
  const [shown, setShown] = useState(request);
  if (request !== shown) {
    setShown(request);
    setFrom(request?.sources[0]?.key ?? null);
    setPending(false);
    setRefusal(null);
  }

  async function create() {
    if (!request || !from) return;
    setPending(true);
    setRefusal(null);
    const refused = await request.onCreate(from);
    setPending(false);
    if (refused) setRefusal(refused);
    else onClose();
  }

  const source = request?.sources.find((s) => s.key === from);
  return (
    <Dialog open={request !== null} onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogContent className="sm:max-w-lg" showCloseButton={false}>
        <div className="grid gap-6">
          <DialogHeader>
            <DialogTitle>Utworzyć wariant {request?.name}?</DialogTitle>
            <DialogDescription>
              Wariant powstanie jako Twój szkic z kopią faz, surowców i typu produktu. Odstępstwa się nie przenoszą: każdy wariant prosi o własne.
            </DialogDescription>
          </DialogHeader>
          {request?.choose ? (
            <Field>
              <FieldLabel htmlFor={`${id}-from`}>Kopia wariantu</FieldLabel>
              <Select items={request.sources.map((s) => ({ value: s.key, label: s.label }))} value={from} onValueChange={(value) => setFrom(value === null ? null : String(value))}>
                <SelectTrigger id={`${id}-from`} className="w-full" aria-describedby={`${id}-from-hint`}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {request.sources.map((s) => (
                    <SelectItem key={s.key} value={s.key}>
                      {s.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FieldDescription id={`${id}-from-hint`}>Receptura nie ma jeszcze zatwierdzonej wersji, więc wariant powstaje z otwartego wariantu.</FieldDescription>
            </Field>
          ) : (
            <p>
              Kopia: <span className="font-medium">{source?.label}</span>
            </p>
          )}
          {refusal ? (
            <Alert variant="destructive">
              <CircleAlertIcon />
              <AlertTitle>Nie można utworzyć wariantu</AlertTitle>
              <AlertDescription>{refusal}</AlertDescription>
            </Alert>
          ) : null}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Anuluj
            </Button>
            <Button type="button" disabled={!from || pending} aria-busy={pending || undefined} onClick={() => void create()}>
              {pending ? <Spinner data-icon="inline-start" aria-hidden /> : null}
              Utwórz wariant
            </Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
}
