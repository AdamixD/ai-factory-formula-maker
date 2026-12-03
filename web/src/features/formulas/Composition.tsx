import { CircleAlertIcon, PlusIcon, TriangleAlertIcon } from "lucide-react";
import { useEffect, useId, useMemo, useState } from "react";
import { refusalOf } from "@/api/client";
import { addLine, addPhase, changeLine, describePhase, moveLine, removeLine, removePhase } from "@/api/formulas";
import { listRawMaterials } from "@/api/raw-materials";
import { useUrlState } from "@/components/blocks/navigation";
import { ErrorState, LoadingState } from "@/components/blocks/states";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "@/components/ui/toast";
import { inactiveRawMaterials, type LineInput, nextLetter, type Phase, shareOf, totalOf } from "@/domain/composition";
import type { Formula, FormulaVersion } from "@/domain/formula";
import { can, type User } from "@/domain/user";
import { type CompositionActions, CompositionTable } from "./CompositionTable";
import { VERSION_STATE } from "./labels";
import { type FieldErrors, LineDialog, type LineDialogMode } from "./LineDialog";
import { PhaseDialog } from "./PhaseDialog";
import type { PickableRawMaterial } from "./RawMaterialPicker";
import { formulaSearch } from "./search";
import { Total } from "./Total";
import { useComposition } from "./useComposition";

// "Skład" of a formula's page (US-03; FR-04, FR-07, FR-08, FR-09): the composition of the chosen
// version with its total. The author of a draft changes it here and every change is saved at once
// (spec Clarifications); everyone else who sees the work reads it.

/** The version "Skład" opens with: the open one, otherwise the one in force, otherwise the newest. */
function defaultVersion(formula: Formula): number {
  const open = formula.versions.find((v) => v.state === "draft" || v.state === "submitted");
  const current = formula.versions.find((v) => v.state === "approved");
  return (open ?? current ?? formula.versions[0])?.version ?? 1;
}

const versionLabel = (v: FormulaVersion) => `v${v.version} · ${VERSION_STATE[v.state].label} · ${v.author.name}`;

const mayEdit = (user: User | null, version: FormulaVersion | undefined) =>
  Boolean(user && version && version.state === "draft" && version.author.id === user.id && can(user.role, "formulas.edit"));

export function Composition({ formula, user }: { formula: Formula; user: User | null }) {
  const id = useId();
  const [search, setSearch] = useUrlState(formulaSearch);
  const chosen = formula.versions.find((v) => v.version === search.version) ?? formula.versions.find((v) => v.version === defaultVersion(formula));
  const versionNumber = chosen?.version ?? null;
  const { load, retry, apply } = useComposition(formula.number, versionNumber);
  const editable = mayEdit(user, chosen);

  const [rawMaterials, setRawMaterials] = useState<PickableRawMaterial[]>([]);
  const [lineMode, setLineMode] = useState<LineDialogMode | null>(null);
  const [phaseToDescribe, setPhaseToDescribe] = useState<Phase | null>(null);
  const [refusal, setRefusal] = useState<string | null>(null);

  useEffect(() => {
    if (!editable) return;
    let live = true;
    listRawMaterials().then(
      (rows) => live && setRawMaterials(rows.filter((r) => r.active)),
      () => live && setRawMaterials([]),
    );
    return () => {
      live = false;
    };
  }, [editable]);

  const composition = load.status === "ready" ? load.composition : null;
  const total = useMemo(() => (composition ? totalOf(composition) : null), [composition]);
  const inactive = composition ? inactiveRawMaterials(composition) : [];
  const number = formula.number;
  const version = versionNumber ?? 1;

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
          moveLine: (line, direction) => void run(() => moveLine(number, version, line.id, direction)),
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
    if (saved) setLineMode(null);
    return refused;
  }

  async function addNextPhase() {
    if (!composition) return;
    const letter = nextLetter(composition.phases);
    if (!letter) return;
    if (await run(() => addPhase(number, version))) setPhaseToDescribe({ letter, description: "", lines: [] });
  }

  const next = composition ? nextLetter(composition.phases) : null;

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <Field className="max-w-sm">
          <FieldLabel htmlFor={`${id}-version`}>Wersja</FieldLabel>
          <Select
            items={formula.versions.map((v) => ({ value: String(v.version), label: versionLabel(v) }))}
            value={versionNumber === null ? null : String(versionNumber)}
            onValueChange={(value) => {
              setRefusal(null);
              setSearch({ version: Number(value) });
            }}
          >
            <SelectTrigger id={`${id}-version`} className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {formula.versions.map((v) => (
                <SelectItem key={v.version} value={String(v.version)}>
                  {versionLabel(v)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <p className="text-muted-foreground">
          {editable
            ? "Zmiany zapisują się od razu."
            : chosen?.state === "draft"
              ? `Wersję roboczą zmienia tylko jej autor (${chosen.author.name}).`
              : "Ta wersja jest tylko do odczytu."}
        </p>
      </div>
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
                {inactive.map((r) => `${r.code} ${r.tradeName}`).join(", ")} – zamień na aktywny surowiec. Nieaktywny surowiec nie blokuje przekazania do zatwierdzenia;
                decyduje recenzent.
              </AlertDescription>
            </Alert>
          ) : null}
          {refusal ? (
            <Alert variant="destructive">
              <CircleAlertIcon />
              <AlertTitle>Nie można wprowadzić zmiany</AlertTitle>
              <AlertDescription>{refusal}</AlertDescription>
            </Alert>
          ) : null}
          <CompositionTable composition={composition} total={total} actions={actions} />
          <Total total={total} />
          {actions && next ? (
            <div>
              <Button variant="outline" onClick={() => void addNextPhase()}>
                <PlusIcon data-icon="inline-start" aria-hidden />
                Dodaj fazę {next}
              </Button>
            </div>
          ) : null}
          <LineDialog mode={lineMode} phases={composition.phases} rawMaterials={rawMaterials} onSave={saveLine} onClose={() => setLineMode(null)} />
          <PhaseDialog
            phase={phaseToDescribe}
            onSave={(description) => (phaseToDescribe ? run(() => describePhase(number, version, phaseToDescribe.letter, description)) : Promise.resolve(false))}
            onClose={() => setPhaseToDescribe(null)}
          />
        </>
      )}
    </div>
  );
}
