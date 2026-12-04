import { CircleAlertIcon } from "lucide-react";
import { useId, useRef, useState } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { CommentSchema } from "@/domain/approval";
import { focusSummary, useDiscardGuard } from "./dialog-form";
import { ErrorSummary, FieldMessage } from "./FieldMessage";

// A dialog with one required text (US-05): the comment of a return, the justification of a
// deviation request and the comment of its rejection (spec FR-007…FR-009). A failed check shows
// the error summary and moves the focus to it (UX-FORM-02); a refusal of the action shows in the
// dialog, which stays open (UX-ACT-03); a dialog with text asks before dropping it (UX-FORM-10).

export interface CommentRequest {
  title: string;
  description: string;
  label: string;
  hint: string;
  submitLabel: string;
  /** Resolves null when it was saved (the dialog then closes), otherwise the refusal to show. */
  onSave: (text: string) => Promise<string | null>;
}

export function CommentDialog({ request, onClose }: { request: CommentRequest | null; onClose: () => void }) {
  const id = useId();
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const [text, setText] = useState("");
  const [error, setError] = useState<string>();
  const [refusal, setRefusal] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  // A newly opened request starts empty (state derived while rendering).
  const [shown, setShown] = useState(request);
  if (request !== shown) {
    setShown(request);
    setText("");
    setError(undefined);
    setRefusal(null);
    setPending(false);
  }

  const dirty = request !== null && text.trim() !== "";
  const guard = useDiscardGuard(dirty, onClose);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!request) return;
    const result = CommentSchema.safeParse(text);
    if (!result.success) {
      setError(result.error.issues[0]?.message);
      focusSummary(`${id}-summary`);
      return;
    }
    setPending(true);
    setRefusal(null);
    const refused = await request.onSave(result.data);
    setPending(false);
    if (refused) setRefusal(refused);
    else onClose();
  }

  return (
    <>
      <Dialog open={request !== null} onOpenChange={(open) => (open ? undefined : guard.requestClose())} disablePointerDismissal={dirty}>
        <DialogContent className="sm:max-w-lg" showCloseButton={false} initialFocus={inputRef}>
          <form onSubmit={submit} noValidate className="grid gap-6">
            <DialogHeader>
              <DialogTitle>{request?.title}</DialogTitle>
              <DialogDescription>{request?.description}</DialogDescription>
            </DialogHeader>
            <ErrorSummary id={`${id}-summary`} items={error ? [{ target: `${id}-text`, message: error }] : []} />
            {refusal ? (
              <Alert variant="destructive">
                <CircleAlertIcon />
                <AlertTitle>Nie można wykonać działania</AlertTitle>
                <AlertDescription>{refusal}</AlertDescription>
              </Alert>
            ) : null}
            <Field data-invalid={error ? true : undefined}>
              <FieldLabel htmlFor={`${id}-text`}>{request?.label}</FieldLabel>
              <FieldDescription id={`${id}-hint`}>{request?.hint}</FieldDescription>
              <FieldMessage id={`${id}-error`} error={error} />
              <Textarea
                id={`${id}-text`}
                ref={inputRef}
                rows={4}
                value={text}
                onChange={(event) => setText(event.target.value)}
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
                {request?.submitLabel}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      {guard.question}
    </>
  );
}
