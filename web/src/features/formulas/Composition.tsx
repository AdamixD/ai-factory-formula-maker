import { CircleAlertIcon, PlusIcon, TriangleAlertIcon } from "lucide-react";
import { useEffect, useId, useMemo, useState } from "react";
import { addLine, addPhase, changeLine, changeProductType, describePhase, moveLine, removeLine, removePhase } from "@/api/formulas";
import { listRawMaterials } from "@/api/raw-materials";
import { useUrlState } from "@/components/blocks/navigation";
import { ErrorState, LoadingState } from "@/components/blocks/states";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "@/components/ui/toast";
import { type FormulaLineInput, inactiveRawMaterials, nextLetter, type Phase, phaseLabel } from "@/domain/composition";
import { approvedWithDeviation, type Formula, type FormulaVersion, type ProductType as Type, shownVersions, versionName, withVersion } from "@/domain/formula";
import { complianceIssues, exceededByInci, flaggedInci } from "@/domain/limit-check";
import { type CurrentUser, hasRole } from "@/domain/user";
import { refusalOf } from "@/api/client";
import { codeText, refusalText } from "@/lib/refusals";
import { ComplianceAlert } from "./ComplianceAlert";
import { type CompositionActions, CompositionTable } from "./CompositionTable";
import { PRODUCT_TYPE_TERM, VERSION_STATE } from "./labels";
import { type FieldErrors, LineDialog, type LineDialogMode, type RawMaterialChoice } from "./LineDialog";
import { LimitTable } from "./LimitTable";
import { PhaseDialog } from "./PhaseDialog";
import { ProductType } from "./ProductType";
import type { PickableRawMaterial } from "./RawMaterialPicker";
import { formulaSearch } from "./search";
import { Total } from "./Total";
import type { CompositionState } from "./useComposition";
import type { DeviationActions } from "./useApproval";
import { chosenVersion } from "./versions";

// "Skład" of a formula's page (US-03; FR-04, FR-07, FR-08, FR-09): the composition of the chosen
// version with its total. The author of a draft changes it here and every change is saved at once
// (spec Clarifications); everyone else who sees the work reads it. Under the total, the limit
// check of the version for its product type, which the author of a draft may change; an approved
// version that exceeds a limit lowered since its approval says so (US-04; FR-10, FR-37, FR-27).

const versionLabel = (v: FormulaVersion) => `${versionName(v)} · ${VERSION_STATE[v.versionStatusCode].label} · ${v.author.userName}`;

const mayEdit = (user: CurrentUser | null, version: FormulaVersion | undefined) =>
  Boolean(user && version && version.versionStatusCode === "draft" && version.author.id === user.id && hasRole(user, "Formula.Author"));

/** The words of the refusals of a change to a draft's composition (contract: the 409 codes of the phase and line operations). */
const NOT_DRAFT = { "version-not-draft": "Wersja nie jest robocza, więc jej składu nie można zmienić." };

/** The API's line fields by the line dialog's (contract FormulaLineInput). */
const LINE_FIELDS: Record<string, "phase" | "rawMaterialId" | "share" | "qs"> = { "/phaseLetterCode": "phase", "/rawMaterialId": "rawMaterialId", "/lineSharePct": "share", "/qsFlag": "qs" };

/** The dialog's field a refused line's 409 belongs to. */
const fieldOfCode = (code: string | undefined): "phase" | "rawMaterialId" | "qs" =>
  code === "phase-unknown" ? "phase" : code === "qs-line-not-water" || code === "qs-line-second" ? "qs" : "rawMaterialId";

export interface CompositionProps {
  formula: Formula;
  user: CurrentUser | null;
  /** The composition of the chosen version, loaded by the page and shared with "Partia" (US-07). */
  state: CompositionState;
  onFormulaChange: (formula: Formula) => void;
  /** The deviation actions of the limit table (US-05, FR-15). */
  deviationActions?: DeviationActions;
}

export function Composition({ formula, user, state, onFormulaChange, deviationActions }: CompositionProps) {
  const id = useId();
  const [search, setSearch] = useUrlState(formulaSearch);
  const chosen = chosenVersion(formula, search.version, user?.id ?? null);
  const { load, retry, apply } = state;
  const editable = mayEdit(user, chosen);

  // The active raw materials for the line dialog, loaded for the author (a failure offers a retry).
  const [catalogueAttempt, setCatalogueAttempt] = useState(0);
  const [catalogue, setCatalogue] = useState<{ attempt: number; rawMaterials: PickableRawMaterial[] | null } | null>(null);
  const [lineMode, setLineMode] = useState<LineDialogMode | null>(null);
  const [phaseToDescribe, setPhaseToDescribe] = useState<Phase | null>(null);
  const [refusal, setRefusal] = useState<string | null>(null);

  useEffect(() => {
    if (!editable) return;
    let live = true;
    listRawMaterials().then(
      (rows) => live && setCatalogue({ attempt: catalogueAttempt, rawMaterials: rows.filter((r) => r.rawMaterialStatusCode === "active") }),
      () => live && setCatalogue({ attempt: catalogueAttempt, rawMaterials: null }),
    );
    return () => {
      live = false;
    };
  }, [editable, catalogueAttempt]);

  const choice: RawMaterialChoice =
    catalogue?.attempt !== catalogueAttempt
      ? { status: "loading" }
      : catalogue.rawMaterials
        ? { status: "ready", rawMaterials: catalogue.rawMaterials }
        : { status: "failed", retry: () => setCatalogueAttempt((n) => n + 1) };

  const composition = load.status === "ready" ? load.composition : null;
  const total = composition?.total ?? null;
  const inactive = composition ? inactiveRawMaterials(composition) : [];
  const productType = chosen?.productTypeCode ?? "leave_on";
  // The limit check the API answers with the composition, for the version's product type (FR-10).
  const checks = useMemo(() => composition?.checks ?? [], [composition]);
  const marks = useMemo(() => exceededByInci(checks), [checks]);
  const issues = useMemo(
    () => (chosen?.versionStatusCode === "approved" && composition ? complianceIssues(checks, composition.appliedLimits ?? []) : []),
    [checks, chosen?.versionStatusCode, composition],
  );
  const flagged = useMemo(() => flaggedInci(issues), [issues]);
  const version = chosen?.id ?? "";

  /** Runs a change from the table; a refusal, in the step's own words, shows above the composition until the next action. */
  async function run(change: () => ReturnType<typeof addPhase>, words: Record<string, string> = {}) {
    setRefusal(null);
    const own = { ...NOT_DRAFT, ...words };
    try {
      return await apply(change, { rethrow: (error) => Boolean(refusalText(error, own)) });
    } catch (error) {
      setRefusal(refusalText(error, own) ?? null);
      return null;
    }
  }

  const actions: CompositionActions | undefined =
    editable && composition && total
      ? {
          addLine: (phase) => {
            setRefusal(null);
            setLineMode({ kind: "add", phase });
          },
          editLine: (line, phase) => {
            setRefusal(null);
            setLineMode({ kind: "edit", phase, line });
          },
          moveLine: async (line, direction) => {
            if (await run(() => moveLine(line.id, direction))) {
              toast.add({ title: `Przesunięto ${line.rawMaterial.rawMaterialCode} ${line.rawMaterial.tradeName} ${direction === "up" ? "w górę" : "w dół"}`, type: "success" });
            }
          },
          removeLine: async (line, phase) => {
            if (await run(() => removeLine(line.id))) {
              toast.add({ title: `Usunięto ${line.rawMaterial.rawMaterialCode} ${line.rawMaterial.tradeName} z fazy ${phaseLabel(phase.phaseLetterCode)}`, type: "success" });
            }
          },
          describePhase: (phase) => {
            setRefusal(null);
            setPhaseToDescribe(phase);
          },
          removePhase: async (phase) => {
            const letter = phaseLabel(phase.phaseLetterCode);
            const words = { "phase-not-empty": `Faza ${letter} ma surowce. Usunąć można tylko pustą fazę.` };
            if (await run(() => removePhase(phase.id), words)) toast.add({ title: `Usunięto fazę ${letter}`, type: "success" });
          },
        }
      : undefined;

  async function saveLine(input: FormulaLineInput): Promise<FieldErrors | undefined> {
    const mode = lineMode;
    if (!mode) return undefined;
    const rawMaterial = (choice.status === "ready" ? choice.rawMaterials : []).find((r) => r.id === input.rawMaterialId) ?? (mode.kind === "edit" ? mode.line.rawMaterial : undefined);
    const code = rawMaterial?.rawMaterialCode ?? "";
    const letter = phaseLabel(input.phaseLetterCode);
    const words = { ...NOT_DRAFT, "raw-material-twice-in-phase": `Surowiec ${code} jest już w fazie ${letter}. Zmień udział w istniejącej linii.` };
    let refused: FieldErrors | undefined;
    const saved = await apply(() => (mode.kind === "add" ? addLine(version, input) : changeLine(mode.line.id, input)), {
      rethrow: (error) => {
        const refusal = refusalOf(error);
        if (!refusal) return false;
        if (refusal.status === 422) {
          // The API's invalid fields, at the dialog's fields; each in the dialog's words for its code.
          refused = Object.fromEntries(
            Object.entries(refusal.fields).flatMap(([pointer, fieldCode]) => {
              const field = LINE_FIELDS[pointer];
              return field ? [[field, codeText(fieldCode, words) ?? fieldCode]] : [];
            }),
          );
          return Object.keys(refused).length > 0;
        }
        const text = refusalText(error, words);
        if (!text) return false;
        refused = { [fieldOfCode(refusal.code)]: text };
        return true;
      },
    }).catch(() => null);
    if (saved) {
      setLineMode(null);
      const name = `${code} ${rawMaterial?.tradeName ?? ""}`.trim();
      toast.add({ title: mode.kind === "add" ? `Dodano ${name} do fazy ${letter}` : `Zapisano ${name}`, type: "success" });
    }
    return refused;
  }

  async function addNextPhase() {
    if (!composition) return;
    const letter = nextLetter(composition.phases.map((p) => p.phaseLetterCode));
    if (!letter) return;
    const changed = await run(() => addPhase(version));
    const added = changed?.phases.find((p) => p.phaseLetterCode === letter);
    if (added) {
      toast.add({ title: `Dodano fazę ${phaseLabel(letter)}`, type: "success" });
      setPhaseToDescribe(added);
    }
  }

  const next = composition ? nextLetter(composition.phases.map((p) => p.phaseLetterCode)) : null;

  async function changeType(type: Type) {
    const changed = await changeProductType(version, type);
    onFormulaChange(withVersion(formula, changed));
    // The limit check follows the new product type (FR-27): the API answers it with the composition.
    retry();
    toast.add({ title: `Zmieniono typ produktu ${chosen ? versionName(chosen) : ""} na ${PRODUCT_TYPE_TERM[type]}`, type: "success" });
  }

  return (
    <div className="grid gap-4">
      <Field className="max-w-sm">
        <FieldLabel htmlFor={`${id}-version`}>Wersja</FieldLabel>
        <Select
          items={shownVersions(formula.versions).map((v) => ({ value: v.id, label: versionLabel(v) }))}
          value={chosen?.id ?? null}
          onValueChange={(value) => {
            setRefusal(null);
            setSearch({ version: String(value) });
          }}
        >
          <SelectTrigger id={`${id}-version`} className="w-full" aria-describedby={`${id}-version-hint`}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {shownVersions(formula.versions).map((v) => (
              <SelectItem key={v.id} value={v.id}>
                {versionLabel(v)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <FieldDescription id={`${id}-version-hint`}>
          {editable
            ? "Zmiany zapisują się od razu."
            : chosen?.versionStatusCode === "draft"
              ? `Wersję roboczą zmienia tylko jej autor (${chosen.author.userName}).`
              : "Ta wersja jest tylko do odczytu."}
        </FieldDescription>
      </Field>
      {chosen ? <ProductType type={chosen.productTypeCode} version={versionName(chosen)} onChange={editable ? changeType : undefined} /> : null}
      {load.status === "failed" ? (
        <ErrorState description="Nie udało się wczytać składu." onRetry={retry} />
      ) : !composition || !total ? (
        <LoadingState rows={6} label="Wczytywanie składu" />
      ) : (
        <>
          {chosen?.versionStatusCode === "draft" && inactive.length > 0 ? (
            <Alert>
              <TriangleAlertIcon />
              <AlertTitle>Skład zawiera surowiec nieaktywny</AlertTitle>
              <AlertDescription>
                {inactive.map((r) => `${r.rawMaterialCode} ${r.tradeName}`).join(", ")} – zamień na aktywny surowiec. Nieaktywny surowiec nie blokuje przesłania do zatwierdzenia;
                decyduje recenzent.
              </AlertDescription>
            </Alert>
          ) : null}
          <ComplianceAlert issues={issues} />
          {refusal ? (
            <Alert variant="destructive">
              <CircleAlertIcon />
              <AlertTitle>Nie można wprowadzić zmiany</AlertTitle>
              <AlertDescription>{refusal}</AlertDescription>
            </Alert>
          ) : null}
          <CompositionTable composition={composition} name={`${formula.formulaNum} ${chosen ? versionName(chosen) : ""}`} marks={marks} flagged={flagged} actions={actions} />
          <Total total={total} />
          {actions && next ? (
            <div>
              <Button variant="outline" onClick={() => void addNextPhase()}>
                <PlusIcon data-icon="inline-start" aria-hidden />
                Dodaj fazę {phaseLabel(next)}
              </Button>
            </div>
          ) : null}
          <section aria-labelledby={`${id}-limits`} className="grid gap-2">
            <h3 id={`${id}-limits`} className="font-medium">
              Limity składników
            </h3>
            <p className="text-muted-foreground">
              Suma każdego składnika ze wszystkich faz porównana z limitem dla typu produktu {PRODUCT_TYPE_TERM[productType]}.
            </p>
            <LimitTable
              checks={checks}
              state={chosen?.versionStatusCode ?? "draft"}
              deviationAccepted={chosen ? approvedWithDeviation(chosen) : false}
              flagged={flagged}
              deviations={chosen?.deviations ?? []}
              deviationActions={deviationActions}
            />
          </section>
          <LineDialog mode={lineMode} phases={composition.phases} choice={choice} onSave={saveLine} onClose={() => setLineMode(null)} />
          <PhaseDialog
            phase={phaseToDescribe}
            onSave={async (description) => {
              if (!phaseToDescribe) return false;
              const saved = await run(() => describePhase(phaseToDescribe.id, description));
              if (saved) toast.add({ title: `Zapisano opis fazy ${phaseLabel(phaseToDescribe.phaseLetterCode)}`, type: "success" });
              return saved !== null;
            }}
            onClose={() => setPhaseToDescribe(null)}
          />
        </>
      )}
    </div>
  );
}
