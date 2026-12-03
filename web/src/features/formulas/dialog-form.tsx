import { useState } from "react";
import { ConfirmDialog } from "@/components/blocks/confirm-dialog";
import { useLeaveGuard } from "@/components/blocks/navigation";

// Behaviour of the editor's dialog forms shared by the line and phase dialogs (./FieldMessage.tsx
// has their error components; specs/014-formula-editor research.md R7).

/** Moves the focus to the error summary once it is on the screen. */
export function focusSummary(id: string): void {
  requestAnimationFrame(() => document.getElementById(id)?.focus());
}

/**
 * Closing a dialog form: without changes it closes at once; with changes (Escape, "Anuluj") it
 * first asks whether to drop them. While it has changes, leaving the page inside the application
 * (a link, the browser's Back) asks the same question, and closing or reloading the tab asks the
 * browser's own, through the navigation block's leave guard (UX-FORM-10). Render `question` next
 * to the dialog.
 */
export function useDiscardGuard(dirty: boolean, close: () => void) {
  const [asking, setAsking] = useState(false);
  const leaving = useLeaveGuard(dirty);
  const requestClose = () => (dirty ? setAsking(true) : close());
  const question = (
    <ConfirmDialog
      open={asking || leaving.blocked}
      onOpenChange={(open) => {
        if (open) return;
        if (leaving.blocked) leaving.stay();
        setAsking(false);
      }}
      title="Odrzucić wpisane zmiany?"
      description="Zmiany w tym oknie nie zostały zapisane i zostaną utracone."
      confirmLabel="Odrzuć zmiany"
      destructive
      onConfirm={() => {
        setAsking(false);
        if (leaving.blocked) leaving.leave();
        close();
      }}
    />
  );
  return { requestClose, question };
}
