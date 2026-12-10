import { CircleAlertIcon, PencilIcon, PowerIcon, PowerOffIcon, Trash2Icon } from "lucide-react";
import { useEffect, useState } from "react";
import { deleteRawMaterial, getRawMaterial, setRawMaterialStatus } from "@/api/raw-materials";
import { ConfirmDialog } from "@/components/blocks/confirm-dialog";
import { StatusBadge } from "@/components/blocks/data-table";
import { useFormat } from "@/components/blocks/i18n";
import { Link, useNavigateTo, useRouteParams } from "@/components/blocks/navigation";
import { PageContainer, PageHeader, PageSection, PageSections } from "@/components/blocks/page";
import { ErrorState, LoadingState, NotFound } from "@/components/blocks/states";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "@/components/ui/toast";
import type { RawMaterial } from "@/domain/raw-material";
import { hasRole } from "@/domain/user";
import { changedBy } from "@/lib/changed";
import { refusalText } from "@/lib/refusals";
import { DefinitionRow } from "@/lib/definition";
import { useSession } from "@/lib/session-context";
import { inFormulas, STATE } from "./labels";

// The details of a raw material (US-02 US1, US2; FR-02, FR-04): its data, composition, last
// change and the formulas that use it; a senior technologist edits, inactivates, activates and
// deletes it. Deleting a used raw material is refused with the reason on the page (BR-14).

type Load = { status: "loading" } | { status: "failed" } | { status: "ready"; rawMaterial: RawMaterial | null };
type Dialog = "inactivate" | "activate" | "delete" | null;

function Data({ rawMaterial }: { rawMaterial: RawMaterial }) {
  const format = useFormat();
  return (
    <dl className="grid gap-3">
      <DefinitionRow term="Kod">
        <span className="font-mono">{rawMaterial.rawMaterialCode}</span>
      </DefinitionRow>
      <DefinitionRow term="Nazwa handlowa">{rawMaterial.tradeName}</DefinitionRow>
      <DefinitionRow term="Funkcja">{rawMaterial.functionDesc}</DefinitionRow>
      <DefinitionRow term="Dostawca">{rawMaterial.supplierName}</DefinitionRow>
      <DefinitionRow term="Stan">
        <StatusBadge {...STATE[rawMaterial.rawMaterialStatusCode]} />
      </DefinitionRow>
      <DefinitionRow term="Ostatnia zmiana">
        {changedBy(rawMaterial.changedBy)} · <span className="tabular-nums">{format.dateTime(rawMaterial.lastChangeTs)}</span>
      </DefinitionRow>
    </dl>
  );
}

function Composition({ rawMaterial }: { rawMaterial: RawMaterial }) {
  const format = useFormat();
  return (
    <Table aria-label={`Skład surowca ${rawMaterial.rawMaterialCode}`}>
      <TableHeader>
        <TableRow>
          <TableHead>INCI</TableHead>
          <TableHead className="text-end">Udział</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rawMaterial.composition.map((item) => (
          <TableRow key={item.ingredientId}>
            <TableCell>
              <Link to="/ingredients/$ingredientId" params={{ ingredientId: item.ingredientId }} className="font-medium underline-offset-4 hover:underline">
                {item.inciName}
              </Link>
            </TableCell>
            <TableCell className="text-end tabular-nums">{format.number(Number(item.compositionSharePct))} %</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function Usage({ rawMaterial }: { rawMaterial: RawMaterial }) {
  if (rawMaterial.usedIn.length === 0) {
    return <p className="text-muted-foreground">Surowiec nie jest użyty w żadnej recepturze.</p>;
  }
  return (
    <Table aria-label={`Receptury z surowcem ${rawMaterial.rawMaterialCode}`}>
      <TableHeader>
        <TableRow>
          <TableHead>Numer</TableHead>
          <TableHead>Nazwa</TableHead>
          <TableHead>Wersje</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rawMaterial.usedIn.map((usage) => (
          <TableRow key={usage.formulaId}>
            <TableCell>
              <Link to="/formulas/$formulaId" params={{ formulaId: usage.formulaId }} className="font-mono font-medium underline-offset-4 hover:underline">
                {usage.formulaNum}
              </Link>
            </TableCell>
            <TableCell>{usage.formulaName}</TableCell>
            <TableCell className="tabular-nums">{usage.versionNames.join(", ")}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

export function RawMaterialPage() {
  const { rawMaterialId: id = "" } = useRouteParams();
  const { user } = useSession();
  const canEdit = hasRole(user, "RawMaterial.Editor");
  const navigateTo = useNavigateTo();
  const [load, setLoad] = useState<Load>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [refused, setRefused] = useState(false);

  useEffect(() => {
    let live = true;
    getRawMaterial(id).then(
      (rawMaterial) => live && setLoad({ status: "ready", rawMaterial }),
      () => live && setLoad({ status: "failed" }),
    );
    return () => {
      live = false;
    };
  }, [id, attempt]);

  const retry = () => {
    setLoad({ status: "loading" });
    setAttempt((n) => n + 1);
  };
  if (load.status === "ready" && !load.rawMaterial) return <NotFound />;
  const rawMaterial = load.status === "ready" ? load.rawMaterial : null;
  const used = rawMaterial?.usedIn.length ?? 0;
  const code = rawMaterial?.rawMaterialCode ?? "";

  async function setActive(active: boolean) {
    const updated = await setRawMaterialStatus(id, active ? "active" : "inactive");
    setRefused(false);
    setLoad({ status: "ready", rawMaterial: updated });
    toast.add({ title: active ? `Surowiec ${code} jest znów aktywny` : `Surowiec ${code} oznaczono jako nieaktywny`, type: "success" });
  }

  async function remove() {
    try {
      await deleteRawMaterial(id);
    } catch (error) {
      const refused = refusalText(error);
      if (refused) toast.add({ title: refused, type: "error" });
      throw error;
    }
    toast.add({ title: `Usunięto surowiec ${code}`, type: "success" });
    navigateTo("/raw-materials");
  }

  const actions =
    canEdit && rawMaterial ? (
      <div className="flex flex-wrap gap-2">
        <Link to="/raw-materials/$rawMaterialId/edit" params={{ rawMaterialId: id }} className={buttonVariants()}>
          <PencilIcon data-icon="inline-start" aria-hidden />
          Edytuj
        </Link>
        {rawMaterial.rawMaterialStatusCode === "active" ? (
          <Button variant="outline" onClick={() => setDialog("inactivate")}>
            <PowerOffIcon data-icon="inline-start" aria-hidden />
            Oznacz jako nieaktywny
          </Button>
        ) : (
          <Button variant="outline" onClick={() => setDialog("activate")}>
            <PowerIcon data-icon="inline-start" aria-hidden />
            Aktywuj
          </Button>
        )}
        <Button variant="destructive" onClick={() => (used > 0 ? setRefused(true) : setDialog("delete"))}>
          <Trash2Icon data-icon="inline-start" aria-hidden />
          Usuń
        </Button>
      </div>
    ) : null;

  // Loading and a failure keep the page's frame (UX-STATE-03, UX-STATE-04).
  return (
    <PageContainer>
      <PageHeader
        title={rawMaterial ? `${rawMaterial.rawMaterialCode} ${rawMaterial.tradeName}` : "Surowiec"}
        description={rawMaterial ? `Surowiec · ${rawMaterial.composition[0]?.inciName ?? ""} · ${rawMaterial.supplierName}` : "Surowiec"}
        actions={actions}
      />
      {refused && used > 0 ? (
        <Alert variant="destructive">
          <CircleAlertIcon aria-hidden />
          <AlertTitle>Nie można usunąć surowca {code}</AlertTitle>
          <AlertDescription>Surowiec jest użyty {inFormulas(used)}. Zamiast usuwać, oznacz go jako nieaktywny.</AlertDescription>
        </Alert>
      ) : null}
      {load.status === "failed" ? (
        <ErrorState description="Nie udało się wczytać surowca." onRetry={retry} />
      ) : (
        <PageSections>
          <PageSection id="data" title="Dane surowca" description="Kod nadaje system przy dodaniu i nie zmienia się.">
            {rawMaterial ? <Data rawMaterial={rawMaterial} /> : <LoadingState rows={4} label="Wczytywanie surowca" />}
          </PageSection>
          <PageSection id="composition" title="Skład" description="Składnik ze Słownika INCI i jego udział w surowcu.">
            {rawMaterial ? <Composition rawMaterial={rawMaterial} /> : <LoadingState rows={1} label="Wczytywanie składu" />}
          </PageSection>
          <PageSection id="usage" title="Używany w recepturach" description="Receptury i ich wersje, w których jest ten surowiec.">
            {rawMaterial ? <Usage rawMaterial={rawMaterial} /> : <LoadingState rows={2} label="Wczytywanie receptur" />}
          </PageSection>
        </PageSections>
      )}
      <ConfirmDialog
        open={dialog === "inactivate"}
        onOpenChange={(open) => setDialog(open ? "inactivate" : null)}
        title={`Oznaczyć surowiec ${code} jako nieaktywny?`}
        description={
          used > 0
            ? `Surowiec jest użyty ${inFormulas(used)}. Nie będzie można wybrać go do nowych pozycji receptur; receptury, w których już jest, pokażą go jako nieaktywny. Możesz go później aktywować.`
            : "Nie będzie można wybrać go do nowych pozycji receptur. Możesz go później aktywować."
        }
        confirmLabel="Oznacz jako nieaktywny"
        onConfirm={() => setActive(false)}
      />
      <ConfirmDialog
        open={dialog === "activate"}
        onOpenChange={(open) => setDialog(open ? "activate" : null)}
        title={`Aktywować surowiec ${code}?`}
        description="Surowiec znów będzie można wybrać do nowych pozycji receptur."
        confirmLabel="Aktywuj"
        onConfirm={() => setActive(true)}
      />
      <ConfirmDialog
        open={dialog === "delete"}
        onOpenChange={(open) => setDialog(open ? "delete" : null)}
        title={`Usunąć surowiec ${code}?`}
        description="Surowiec zniknie z katalogu, a jego kod nie zostanie nadany ponownie. Tego nie można cofnąć."
        confirmLabel="Usuń surowiec"
        destructive
        onConfirm={remove}
      />
    </PageContainer>
  );
}
