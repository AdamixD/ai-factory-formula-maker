import { CircleAlertIcon } from "lucide-react";
import { useMessages } from "@/components/blocks/i18n";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";

// The dialog forms of the formula editor behave as the form-page block's forms (UX-FORM-02,
// UX-FORM-03, UX-FORM-10), with the block's own texts: each error at its field with "Błąd:" for
// screen readers, a summary titled "Wystąpił problem" that takes the focus and whose items move
// the focus to their field, and a question before typed changes are dropped. The catalogue has
// no dialog form yet (requested from ai-factory-core; specs/014-formula-editor research.md R7).

export function FieldMessage({ id, error }: { id: string; error?: string }) {
  const t = useMessages();
  if (!error) return null;
  return (
    <FieldError id={id} role={undefined}>
      <span className="sr-only">{t.form.errorPrefix} </span>
      {error}
    </FieldError>
  );
}

export interface SummaryItem {
  /** The id of the control the item focuses. */
  target: string;
  message: string;
}

export function ErrorSummary({ items, id }: { items: SummaryItem[]; id: string }) {
  const t = useMessages();
  if (items.length === 0) return null;
  return (
    <Alert variant="destructive" id={id} tabIndex={-1} aria-labelledby={`${id}-title`}>
      <CircleAlertIcon />
      <AlertTitle id={`${id}-title`}>{t.form.errorSummaryTitle}</AlertTitle>
      <AlertDescription>
        <ul className="grid gap-1">
          {items.map((item) => (
            <li key={item.target}>
              {/* A long message wraps within the dialog instead of widening it (#15 R7-1). */}
              <Button type="button" variant="link" size="sm" className="h-auto shrink justify-start p-0 text-left whitespace-normal text-destructive" onClick={() => document.getElementById(item.target)?.focus()}>
                {item.message}
              </Button>
            </li>
          ))}
        </ul>
      </AlertDescription>
    </Alert>
  );
}
