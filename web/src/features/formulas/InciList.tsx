import { CircleAlertIcon, CopyIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { getInciList } from "@/api/formulas";
import { StatusBadge } from "@/components/blocks/data-table";
import { ErrorState, LoadingState } from "@/components/blocks/states";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";

// "Skład INCI" of a formula's page for marketing (US-08; FR-31, BR-19;
// specs/037-formula-sheet-marketing-view research R5): the chosen approved version as one line of
// INCI names in descending order, as on the packaging, with "Kopiuj"; never shares or masses.

type Load = { status: "loading" } | { status: "failed" } | { status: "ready"; inci: string[] };

/** `version`: the key of the chosen approved version ("2"); `superseded`: it is no longer in force. */
export function InciList({ number, version, superseded }: { number: string; version: string; superseded: boolean }) {
  const [attempt, setAttempt] = useState(0);
  const key = `${number}/${version}/${attempt}`;
  const [result, setResult] = useState<{ key: string; load: Load } | null>(null);
  // A failed copy stays next to the line: the user has to copy it by hand (UX-FEED-02).
  const [copyFailed, setCopyFailed] = useState(false);
  const load: Load = result?.key === key ? result.load : { status: "loading" };

  useEffect(() => {
    let live = true;
    getInciList(number, version).then(
      (inci) => live && setResult({ key, load: { status: "ready", inci } }),
      () => live && setResult({ key, load: { status: "failed" } }),
    );
    return () => {
      live = false;
    };
  }, [number, version, key]);

  if (load.status === "failed") return <ErrorState description="Nie udało się wczytać składu INCI." onRetry={() => setAttempt((n) => n + 1)} />;
  if (load.status === "loading") return <LoadingState rows={2} label="Wczytywanie składu INCI" />;
  const line = load.inci.join(", ");

  async function copy() {
    try {
      await navigator.clipboard.writeText(line);
      setCopyFailed(false);
      toast.add({ title: "Skopiowano skład INCI", type: "success" });
    } catch {
      setCopyFailed(true);
    }
  }

  return (
    <div className="grid gap-4">
      {superseded ? (
        <div>
          <StatusBadge label="Wersja nieobowiązująca" tone="neutral" />
        </div>
      ) : null}
      <p>{line}</p>
      <div>
        <Button variant="outline" onClick={copy}>
          <CopyIcon />
          Kopiuj
        </Button>
      </div>
      {copyFailed ? (
        <Alert variant="destructive">
          <CircleAlertIcon />
          <AlertDescription>Nie udało się skopiować składu INCI. Zaznacz tekst i skopiuj go ręcznie.</AlertDescription>
        </Alert>
      ) : null}
    </div>
  );
}
