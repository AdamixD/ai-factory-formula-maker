import { CircleAlertIcon, PlusIcon, TriangleAlertIcon } from "lucide-react";
import { useEffect, useId, useMemo, useState } from "react";
import { refusalOf } from "@/api/client";
import { addLine, addPhase, changeLine, changeProductType, describePhase, moveLine, removeLine, removePhase } from "@/api/formulas";
import { listRawMaterials } from "@/api/raw-materials";
import { useUrlState } from "@/components/blocks/navigation";
import { ErrorState, LoadingState } from "@/components/blocks/states";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "@/components/ui/toast";
import { inactiveRawMaterials, type LineInput, nextLetter, type Phase, shareOf, totalOf } from "@/domain/composition";
import { type Formula, type FormulaVersion, type ProductType as Type, shownVersions, versionKey, versionName } from "@/domain/formula";
import { checkLimits, complianceIssues, exceededByInci, flaggedInci } from "@/domain/limit-check";
import { can, type User } from "@/domain/user";
import { ComplianceAlert } from "./ComplianceAlert";
import { type CompositionActions, CompositionTable } from "./CompositionTable";
import { VERSION_STATE } from "./labels";
import { type FieldErrors, LineDialog, type LineDialogMode, type RawMaterialChoice } from "./LineDialog";
import { LimitTable } from "./LimitTable";
import { PhaseDialog } from "./PhaseDialog";
import { ProductType } from "./ProductType";
import type { PickableRawMaterial } from "./RawMaterialPicker";
import { formulaSearch, paramKey, versionParam } from "./search";
import { Total } from "./Total";
import type { CompositionState } from "./useComposition";
import type { DeviationActions } from "./useApproval";
import { chosenVersion } from "./versions";

// "Skład" of a formula's page (US-03; FR-04, FR-07, FR-08, FR-09): the composition of the chosen
// version with its total. The author of a draft changes it here and every change is saved at once
// (spec Clarifications); everyone else who sees the work reads it. Under the total, the limit
// check of the version for its product type, which the author of a draft may change; an approved
// version that exceeds a limit lowered since its approval says so (US-04; FR-10, FR-25, FR-27).

const versionLabel = (v: FormulaVersion) => `${versionName(v)} · ${VERSION_STATE[v.state].label} · ${v.author.name}`;

const mayEdit = (user: User | null, version: FormulaVersion | undefined) =>
  Boolean(user && version && version.state === "draft" && version.author.id === user.id && can(user.role, "formulas.edit"));

export interface CompositionProps {
  formula: Formula;
  user: User | null;
  /** The composition of the chosen version, loaded by the page and shared with "Partia" (US-07). */
  state: CompositionState;
  onFormulaChange: (formula: Formula) => void;
  /** The deviation actions of the limit table (US-05, FR-15). */
  deviationActions?: DeviationActions;
}

export function Composition({ formula, user, state, onFormulaChange, deviationActions }: CompositionProps) {
  const id = useId();
  const [search, setSearch] = useUrlState(formulaSearch);
  const chosen = chosenVersion(formula, paramKey(search.version), user?.id ?? null);
  const chosenKey = chosen ? versionKey(chosen) : null;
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
      (rows) => live && setCatalogue({ attempt: catalogueAttempt, rawMaterials: rows.filter((r) => r.active) }),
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
  const total = useMemo(() => (composition ? totalOf(composition) : null), [composition]);
  const inactive = composition ? inactiveRawMaterials(composition) : [];
  const productType = chosen?.productType ?? "leave-on";
  const checks = useMemo(() => (composition ? checkLimits(composition.phases, composition.ingredients, productType) : []), [composition, productType]);
  const marks = useMemo(() => exceededByInci(checks), [checks]);
  const issues = useMemo(
    () => (chosen?.state === "approved" && composition ? complianceIssues(checks, composition.appliedLimits ?? []) : []),
    [checks, chosen?.state, composition],
  );
  const flagged = useMemo(() => flaggedInci(issues), [issues]);
  const number = formula.number;
  const version = chosenKey ?? "1A";

  /** Runs a change from the table; a refusal shows above the composition until the next action. */
  async function run(change: () => ReturnType<typeof addPhase>): Promise<boolean> {
    setRefusal(null);
    try {
      return await apply(change, { rethrow: (error) => Boolean(refusalOf(error)?.message) });
    } catch (error) {
      setRefusal(refusalOf(error)?.message ?? null);
      return false;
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
            setLineMode({ kind: "edit", phase, line, computedShare: shareOf(line, total) });
          },
          moveLine: async (line, direction) => {
            if (await run(() => moveLine(number, version, line.id, direction))) {
              toast.add({ title: `Przesunięto ${line.rawMaterial.code} ${line.rawMaterial.tradeName} ${direction === "up" ? "w górę" : "w dół"}`, type: "success" });
            }
          },
          removeLine: async (line, phase) => {
            if (await run(() => removeLine(number, version, line.id))) {
              toast.add({ title: `Usunięto ${line.rawMaterial.code} ${line.rawMaterial.tradeName} z fazy ${phase.letter}`, type: "success" });
            }
          },
          describePhase: (phase) => {
            setRefusal(null);
            setPhaseToDescribe(phase);
          },
          removePhase: async (phase) => {
            if (await run(() => removePhase(number, version, phase.letter))) toast.add({ title: `Usunięto fazę ${phase.letter}`, type: "success" });
          },
        }
      : undefined;

  async function saveLine(input: LineInput): Promise<FieldErrors | undefined> {
    const mode = lineMode;
    if (!mode) return undefined;
    let refused: FieldErrors | undefined;
    const saved = await apply(() => (mode.kind === "add" ? addLine(number, version, input) : changeLine(number, version, mode.line.id, input)), {
      rethrow: (error) => {
        const r = refusalOf(error);
        if (!r?.message) return false;
        refused = { [r.field === "phase" || r.field === "share" || r.field === "qs" ? r.field : "rawMaterialCode"]: r.message };
        return true;
      },
    }).catch(() => false);
    if (saved) {
      setLineMode(null);
      const rawMaterial = (choice.status === "ready" ? choice.rawMaterials : []).find((r) => r.code === input.rawMaterialCode) ?? (mode.kind === "edit" ? mode.line.rawMaterial : undefined);
      const name = `${input.rawMaterialCode} ${rawMaterial?.tradeName ?? ""}`.trim();
      toast.add({ title: mode.kind === "add" ? `Dodano ${name} do fazy ${input.phase}` : `Zapisano ${name}`, type: "success" });
    }
    return refused;
  }

  async function addNextPhase() {
    if (!composition) return;
    const letter = nextLetter(composition.phases);
    if (!letter) return;
    if (await run(() => addPhase(number, version))) {
      toast.add({ title: `Dodano fazę ${letter}`, type: "success" });
      setPhaseToDescribe({ letter, description: "", lines: [] });
    }
  }

  const next = composition ? nextLetter(composition.phases) : null;

  async function changeType(type: Type) {
    const changed = await changeProductType(number, version, type);
    onFormulaChange(changed);
    toast.add({ title: `Zmieniono typ produktu ${chosen ? versionName(chosen) : ""} na ${type}`, type: "success" });
  }

  return (
    <div className="grid gap-4">
      <Field className="max-w-sm">
        <FieldLabel htmlFor={`${id}-version`}>Wersja</FieldLabel>
        <Select
          items={shownVersions(formula.versions).map((v) => ({ value: versionKey(v), label: versionLabel(v) }))}
          value={chosenKey}
          onValueChange={(value) => {
            setRefusal(null);
            setSearch({ version: versionParam(String(value)) });
          }}
        >
          <SelectTrigger id={`${id}-version`} className="w-full" aria-describedby={`${id}-version-hint`}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {shownVersions(formula.versions).map((v) => (
              <SelectItem key={versionKey(v)} value={versionKey(v)}>
                {versionLabel(v)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <FieldDescription id={`${id}-version-hint`}>
          {editable
            ? "Zmiany zapisują się od razu."
            : chosen?.state === "draft"
              ? `Wersję roboczą zmienia tylko jej autor (${chosen.author.name}).`
              : "Ta wersja jest tylko do odczytu."}
        </FieldDescription>
      </Field>
      {chosen ? <ProductType type={chosen.productType} version={versionName(chosen)} onChange={editable ? changeType : undefined} /> : null}
      {load.status === "failed" ? (
        <ErrorState description="Nie udało się wczytać składu." onRetry={retry} />
      ) : !composition || !total ? (
        <LoadingState rows={6} label="Wczytywanie składu" />
      ) : (
        <>
          {chosen?.state === "draft" && inactive.length > 0 ? (
            <Alert>
              <TriangleAlertIcon />
              <AlertTitle>Skład zawiera surowiec nieaktywny</AlertTitle>
              <AlertDescription>
                {inactive.map((r) => `${r.code} ${r.tradeName}`).join(", ")} – zamień na aktywny surowiec. Nieaktywny surowiec nie blokuje przesłania do zatwierdzenia;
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
          <CompositionTable composition={composition} name={chosen ? versionName(chosen) : ""} total={total} marks={marks} flagged={flagged} actions={actions} />
          <Total total={total} />
          {actions && next ? (
            <div>
              <Button variant="outline" onClick={() => void addNextPhase()}>
                <PlusIcon data-icon="inline-start" aria-hidden />
                Dodaj fazę {next}
              </Button>
            </div>
          ) : null}
          <section aria-labelledby={`${id}-limits`} className="grid gap-2">
            <h3 id={`${id}-limits`} className="font-medium">
              Limity składników
            </h3>
            <p className="text-muted-foreground">
              Suma każdego składnika ze wszystkich faz porównana z limitem dla typu produktu {productType}.
            </p>
            <LimitTable
              checks={checks}
              state={chosen?.state ?? "draft"}
              deviationAccepted={chosen?.deviationAccepted ?? false}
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
              const saved = await run(() => describePhase(number, version, phaseToDescribe.letter, description));
              if (saved) toast.add({ title: `Zapisano opis fazy ${phaseToDescribe.letter}`, type: "success" });
              return saved;
            }}
            onClose={() => setPhaseToDescribe(null)}
          />
        </>
      )}
    </div>
  );
}
