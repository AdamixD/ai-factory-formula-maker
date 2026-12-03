import { CircleAlertIcon } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";

// Errors of the dialog forms of the formula editor, as the form-page block shows them (UX-FORM-02,
// UX-FORM-03): each at its field with "Błąd:" for screen readers, and a summary above the fields
// whose items move the focus to the field. The catalogue has no dialog form yet (research.md R7).

export function FieldMessage({ id, error }: { id: string; error?: string }) {
  if (!error) return null;
  return (
    <FieldError id={id} role={undefined}>
      <span className="sr-only">Błąd: </span>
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
  if (items.length === 0) return null;
  return (
    <Alert variant="destructive" id={id} tabIndex={-1}>
      <CircleAlertIcon />
      <AlertTitle>{items.length === 1 ? "Popraw 1 błąd" : `Popraw błędy: ${items.length}`}</AlertTitle>
      <AlertDescription>
        <ul className="grid gap-1">
          {items.map((item) => (
            <li key={item.target}>
              <Button variant="link" size="sm" className="h-auto p-0 text-destructive" onClick={() => document.getElementById(item.target)?.focus()}>
                {item.message}
              </Button>
            </li>
          ))}
        </ul>
      </AlertDescription>
    </Alert>
  );
}
