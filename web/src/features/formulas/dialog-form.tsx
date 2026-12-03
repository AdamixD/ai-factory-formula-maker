import { useEffect, useState } from "react";
import { ConfirmDialog } from "@/components/blocks/confirm-dialog";

// Behaviour of the editor's dialog forms shared by the line and phase dialogs (./FieldMessage.tsx
// has their error components; specs/014-formula-editor research.md R7).

/** Moves the focus to the error summary once it is on the screen. */
export function focusSummary(id: string): void {
  requestAnimationFrame(() => document.getElementById(id)?.focus());
}

/**
 * Closing a dialog form: without changes it closes at once; with changes (Escape, "Anuluj") it
 * first asks whether to drop them, and closing the tab asks the browser's question (UX-FORM-10).
 * Render `question` next to the dialog.
 */
export function useDiscardGuard(dirty: boolean, close: () => void) {
  const [asking, setAsking] = useState(false);
  // Closing or reloading the tab with changes asks the browser's own question (as the form block).
  useEffect(() => {
    if (!dirty) return;
    const ask = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", ask);
    return () => window.removeEventListener("beforeunload", ask);
  }, [dirty]);
  const requestClose = () => (dirty ? setAsking(true) : close());
  const question = (
    <ConfirmDialog
      open={asking}
      onOpenChange={setAsking}
      title="Odrzucić wpisane zmiany?"
      description="Zmiany w tym oknie nie zostały zapisane i zostaną utracone."
      confirmLabel="Odrzuć zmiany"
      destructive
      onConfirm={() => {
        setAsking(false);
        close();
      }}
    />
  );
  return { requestClose, question };
}
