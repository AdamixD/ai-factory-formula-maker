import { CircleAlertIcon, PencilIcon, PowerIcon, PowerOffIcon, Trash2Icon } from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";
import { refusalOf } from "@/api/client";
import { deleteRawMaterial, getRawMaterial, setRawMaterialActive } from "@/api/raw-materials";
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
import type { RawMaterialDetails } from "@/domain/raw-material";
import { can } from "@/domain/user";
import { changedBy } from "@/lib/changed";
import { useSession } from "@/lib/session-context";
import { inFormulas, STATE } from "./labels";

// The details of a raw material (US-02 US1, US2; FR-02, FR-04): its data, composition, last
// change and the formulas that use it; a senior technologist edits, inactivates, activates and
// deletes it. Deleting a used raw material is refused with the reason on the page (BR-14).

type Load = { status: "loading" } | { status: "failed" } | { status: "ready"; rawMaterial: RawMaterialDetails | null };
type Dialog = "inactivate" | "activate" | "delete" | null;

function Row({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div className="grid gap-1 sm:grid-cols-3 sm:gap-4">
      <dt className="text-muted-foreground">{term}</dt>
      <dd className="sm:col-span-2">{children}</dd>
    </div>
  );
}

function Data({ rawMaterial }: { rawMaterial: RawMaterialDetails }) {
  const format = useFormat();
  return (
    <dl className="grid gap-3">
      <Row term="Kod">
        <span className="font-mono">{rawMaterial.code}</span>
      </Row>
      <Row term="Nazwa handlowa">{rawMaterial.tradeName}</Row>
      <Row term="Funkcja">{rawMaterial.function}</Row>
      <Row term="Dostawca">{rawMaterial.supplier}</Row>
      <Row term="Cena">
        <span className="tabular-nums">{format.currency(rawMaterial.price, "PLN")} / kg</span>
      </Row>
      <Row term="Data ceny">
        <span className="tabular-nums">{format.date(rawMaterial.priceDate, "medium")}</span>
      </Row>
      <Row term="Stan">
        <StatusBadge {...STATE[rawMaterial.active ? "active" : "inactive"]} />
      </Row>
      <Row term="Ostatnia zmiana">
        {changedBy(rawMaterial.changed)} · <span className="tabular-nums">{format.dateTime(rawMaterial.changed.at)}</span>
      </Row>
    </dl>
  );
}

function Composition({ rawMaterial }: { rawMaterial: RawMaterialDetails }) {
  const format = useFormat();
  return (
    <Table aria-label={`Skład surowca ${rawMaterial.code}`}>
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
              <Link to="/ingredients/$id" params={{ id: item.ingredientId }} className="font-medium underline-offset-4 hover:underline">
                {item.inci}
              </Link>
            </TableCell>
            <TableCell className="text-end tabular-nums">{format.number(item.share)} %</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function Usage({ rawMaterial }: { rawMaterial: RawMaterialDetails }) {
  if (rawMaterial.usedIn.length === 0) {
    return <p className="text-muted-foreground">Surowiec nie jest użyty w żadnej recepturze.</p>;
  }
  return (
    <Table aria-label={`Receptury z surowcem ${rawMaterial.code}`}>
      <TableHeader>
        <TableRow>
          <TableHead>Numer</TableHead>
          <TableHead>Nazwa</TableHead>
          <TableHead>Wersje</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rawMaterial.usedIn.map((usage) => (
          <TableRow key={usage.number}>
            <TableCell>
              <Link to="/formulas/$number" params={{ number: usage.number }} className="font-mono font-medium underline-offset-4 hover:underline">
                {usage.number}
              </Link>
            </TableCell>
            <TableCell>{usage.name}</TableCell>
            <TableCell className="tabular-nums">{usage.versions.map((v) => `v${v}`).join(", ")}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

export function RawMaterialPage() {
  const { code = "" } = useRouteParams();
  const { user } = useSession();
  const canEdit = user ? can(user.role, "rawMaterials.edit") : false;
  const navigateTo = useNavigateTo();
  const [load, setLoad] = useState<Load>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [refused, setRefused] = useState(false);

  useEffect(() => {
    let live = true;
    getRawMaterial(code).then(
      (rawMaterial) => live && setLoad({ status: "ready", rawMaterial }),
      () => live && setLoad({ status: "failed" }),
    );
    return () => {
      live = false;
    };
  }, [code, attempt]);

  const retry = () => {
    setLoad({ status: "loading" });
    setAttempt((n) => n + 1);
  };
  if (load.status === "ready" && !load.rawMaterial) return <NotFound />;
  const rawMaterial = load.status === "ready" ? load.rawMaterial : null;
  const used = rawMaterial?.usedIn.length ?? 0;

  async function setActive(active: boolean) {
    const updated = await setRawMaterialActive(code, active);
    setRefused(false);
    setLoad({ status: "ready", rawMaterial: updated });
    toast.add({ title: active ? `Surowiec ${code} jest znów aktywny` : `Surowiec ${code} oznaczono jako nieaktywny`, type: "success" });
  }

  async function remove() {
    try {
      await deleteRawMaterial(code);
    } catch (error) {
      const refusal = refusalOf(error);
      if (refusal?.message) toast.add({ title: refusal.message, type: "error" });
      throw error;
    }
    toast.add({ title: `Usunięto surowiec ${code}`, type: "success" });
    navigateTo("/raw-materials");
  }

  const actions =
    canEdit && rawMaterial ? (
      <div className="flex flex-wrap gap-2">
        <Link to="/raw-materials/$code/edit" params={{ code }} className={buttonVariants()}>
          <PencilIcon data-icon="inline-start" aria-hidden />
          Edytuj
        </Link>
        {rawMaterial.active ? (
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
        title={rawMaterial ? `${rawMaterial.code} ${rawMaterial.tradeName}` : code}
        description={rawMaterial ? `Surowiec · ${rawMaterial.composition[0]?.inci ?? ""} · ${rawMaterial.supplier}` : "Surowiec"}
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
          <PageSection id="data" title="Dane surowca" description="Cena w PLN za kilogram; data ceny zmienia się przy każdej zmianie ceny.">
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
