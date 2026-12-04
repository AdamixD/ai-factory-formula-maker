import { CopyIcon, GitCompareArrowsIcon, PlusIcon } from "lucide-react";
import { useId, useState } from "react";
import { refusalOf } from "@/api/client";
import { copyVersion, startVariant } from "@/api/formulas";
import { StatusBadge } from "@/components/blocks/data-table";
import { useFormat } from "@/components/blocks/i18n";
import { Link, useNavigateTo } from "@/components/blocks/navigation";
import { Button, buttonVariants } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "@/components/ui/toast";
import { type Formula, type FormulaVersion, findShownVersion, findVersion, variantNote, versionKey, versionName } from "@/domain/formula";
import { pendingDeviations } from "@/domain/approval";
import { mayCopy } from "@/domain/draft";
import type { User } from "@/domain/user";
import { mayStartVariant, nextVariant, variantSources } from "@/domain/variant";
import { cn } from "cn";
import { DEVIATION_STATE, NOT_COMPLIANT, VERSION_STATE } from "./labels";
import { versionParam } from "./search";
import { CopyDialog, type CopyRequest } from "./CopyDialog";
import { VariantDialog, type VariantRequest } from "./VariantDialog";

// "Wersje" of the formula page (US-01, US-04, US-05; US-06 Clarifications 1, 2, 4, 7): every
// version newest first with its state, author and approval; a version's name chooses it for the
// page; two ticked rows open "Porównanie"; "Nowy wariant" starts a variant (specs/029-parallel-variants
// research R4, R8). Marketing sees only approved versions, with no tick boxes and no new variant.
// "Kopiuj recepturę" copies the version shown into a new formula, and a discarded variant stays as
// a row that cannot be shown or ticked (US-09; FR-22, FR-35; specs/034-copy-take-over-discard R6, R7).

const FAILED = "Nie udało się utworzyć wariantu. Spróbuj ponownie.";
const COPY_FAILED = "Nie udało się skopiować receptury. Spróbuj ponownie.";

const FIRST = "Zaznacz dwie wersje, aby je porównać.";

/** Older first, so a comparison reads from the earlier version to the later one. */
const byAge = (a: FormulaVersion, b: FormulaVersion) => a.version - b.version || (a.letter ?? "").localeCompare(b.letter ?? "");

export interface VersionsProps {
  formula: Formula;
  user: User | null;
  /** The user sees work in progress: tick boxes and "Porównaj" (FR-33, not for marketing). */
  withWork: boolean;
  /** The key of the version the page shows. */
  chosen: string | null;
  onChoose: (key: string) => void;
  /** A new variant was created: the page shows the formula and the variant. */
  onCreated: (formula: Formula, key: string) => void;
}

export function VersionsTable({ formula, user, withWork, chosen, onChoose, onCreated }: VersionsProps) {
  const id = useId();
  const format = useFormat();
  const [ticked, setTicked] = useState<readonly string[]>([]);
  const [variant, setVariant] = useState<VariantRequest | null>(null);
  const [copy, setCopy] = useState<CopyRequest | null>(null);
  const navigateTo = useNavigateTo();
  const shown = chosen ? findShownVersion(formula, chosen) : undefined;
  const mayCopyShown = withWork && mayCopy(user, shown);

  // Ticks of versions the formula no longer has are dropped (derived while rendering).
  const shownTicks = ticked.filter((key) => findShownVersion(formula, key));
  const pair = shownTicks
    .map((key) => findVersion(formula, key)!)
    .sort(byAge)
    .map(versionKey);
  const next = nextVariant(formula);
  const sources = variantSources(formula);
  const mayStart = withWork && mayStartVariant(user) && sources.length > 0;

  const toggle = (key: string, checked: boolean) => setTicked((current) => (checked ? [...current.filter((k) => k !== key), key] : current.filter((k) => k !== key)));

  function openVariant() {
    if ("refusal" in next) return;
    const current = sources[0]?.state === "approved";
    const created = { version: next.version, letter: next.letter, state: "draft" as const };
    const name = versionName(created);
    setVariant({
      name,
      choose: !current,
      sources: sources.map((v) => ({
        key: versionKey(v),
        label: current ? `${versionName(v)} · wersja obowiązująca` : `${versionName(v)} · ${VERSION_STATE[v.state].label} · ${v.author.name}`,
      })),
      onCreate: async (from) => {
        try {
          const changed = await startVariant(formula.number, from);
          toast.add({ title: `Utworzono wariant ${name}`, type: "success" });
          onCreated(changed, versionKey(created));
          return null;
        } catch (error) {
          return refusalOf(error)?.message ?? FAILED;
        }
      },
    });
  }

  function openCopy() {
    if (!shown) return;
    const key = versionKey(shown);
    setCopy({
      source: `${formula.number} ${versionName(shown)}`,
      name: `Kopia – ${formula.name}`,
      onCopy: async (input) => {
        try {
          const created = await copyVersion(formula.number, key, input);
          toast.add({ title: `Utworzono recepturę ${created.number}`, description: `Kopia ${formula.number} ${versionName(shown)} jako szkic v1 A.`, type: "success" });
          // The dialog opens the copy once it has closed: while it holds typed values it guards against leaving the page.
          return { opened: () => navigateTo(`/formulas/${encodeURIComponent(created.number)}`) };
        } catch (error) {
          const refusal = refusalOf(error);
          return refusal?.message ? { field: refusal.field, message: refusal.message } : { message: COPY_FAILED };
        }
      },
    });
  }

  return (
    <div className="grid gap-4">
      {withWork ? (
        <div className="flex flex-wrap items-center gap-3">
          {pair.length === 2 ? (
            <Link
              to="/formulas/$number/compare"
              params={{ number: formula.number }}
              search={{ left: versionParam(pair[0]!), right: versionParam(pair[1]!) }}
              className={cn(buttonVariants({ variant: "outline" }))}
            >
              <GitCompareArrowsIcon data-icon="inline-start" aria-hidden />
              Porównaj
            </Link>
          ) : (
            <Button type="button" variant="outline" disabled aria-describedby={`${id}-compare-hint`}>
              <GitCompareArrowsIcon data-icon="inline-start" aria-hidden />
              Porównaj
            </Button>
          )}
          {mayStart ? (
            <Button type="button" variant="outline" disabled={"refusal" in next} aria-describedby={"refusal" in next ? `${id}-variant-hint` : undefined} onClick={openVariant}>
              <PlusIcon data-icon="inline-start" aria-hidden />
              Nowy wariant
            </Button>
          ) : null}
          {mayCopyShown ? (
            <Button type="button" variant="outline" onClick={openCopy}>
              <CopyIcon data-icon="inline-start" aria-hidden />
              Kopiuj recepturę
            </Button>
          ) : null}
          <p id={`${id}-compare-hint`} className="text-muted-foreground">
            {pair.length === 2
              ? `Zaznaczone: ${pair.map((key) => versionName(findVersion(formula, key)!)).join(" i ")}. Aby wybrać inną wersję, odznacz jedną z nich.`
              : FIRST}
          </p>
          {mayStart && "refusal" in next ? (
            <p id={`${id}-variant-hint`} className="text-muted-foreground">
              Wersja ma już warianty A–Z.
            </p>
          ) : null}
        </div>
      ) : null}
      <Table aria-label={`Wersje receptury ${formula.number}`}>
        <TableHeader>
          <TableRow>
            {withWork ? (
              <TableHead className="w-10">
                <span className="sr-only">Do porównania</span>
              </TableHead>
            ) : null}
            <TableHead>Wersja</TableHead>
            <TableHead>Stan</TableHead>
            <TableHead>Autor</TableHead>
            <TableHead>Utworzona</TableHead>
            <TableHead>Zatwierdzenie</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {formula.versions.map((version) => {
            const key = versionKey(version);
            const name = versionName(version);
            const note = variantNote(version);
            const isTicked = shownTicks.includes(key);
            const current = key === chosen;
            const discarded = version.state === "discarded";
            // Who discarded the variant and when (research R4: the name after a colon, never declined).
            const discard = discarded ? [...version.history].reverse().find((e) => e.type === "discarded") : undefined;
            return (
              // The ticked rows carry the table's selected tint; the shown version says so in its name cell.
              <TableRow key={key} data-state={isTicked ? "selected" : undefined}>
                {withWork ? (
                  <TableCell>
                    {/* A discarded variant has no composition to compare (FR-009). */}
                    {discarded ? null : (
                      <Checkbox
                        aria-label={`Porównaj ${name}`}
                        checked={isTicked}
                        disabled={!isTicked && shownTicks.length >= 2}
                        onCheckedChange={(checked) => toggle(key, checked)}
                      />
                    )}
                  </TableCell>
                ) : null}
                <TableCell>
                  <span className="grid justify-items-start">
                    {discarded ? (
                      <span className="font-medium tabular-nums">{name}</span>
                    ) : current ? (
                      <span className="font-medium tabular-nums" aria-current="true">
                        {name} <span className="font-normal text-muted-foreground">· pokazana</span>
                      </span>
                    ) : (
                      <Button type="button" variant="link" className="h-auto p-0 font-medium tabular-nums" aria-label={`Pokaż ${name}`} onClick={() => onChoose(key)}>
                        {name}
                      </Button>
                    )}
                    {note ? <span className="text-muted-foreground">{note}</span> : null}
                    <span className="text-muted-foreground">typ {version.productType}</span>
                  </span>
                </TableCell>
                <TableCell className="whitespace-normal">
                  <span className="flex flex-wrap gap-2">
                    <StatusBadge {...VERSION_STATE[version.state]} />
                    {discard ? (
                      <span className="text-muted-foreground">
                        odrzucenie: {discard.by.name}, <span className="tabular-nums">{format.date(discard.at, "medium")}</span>
                      </span>
                    ) : null}
                    {/* A variant waiting for a deviation decision, so the head of R&D finds it among the variants. */}
                    {withWork && pendingDeviations(version).length > 0 ? <StatusBadge {...DEVIATION_STATE.pending} /> : null}
                    {version.deviationAccepted ? <StatusBadge label="Z odstępstwem" tone="warning" /> : null}
                    {version.notCompliant && version.state === "approved" ? <StatusBadge label={NOT_COMPLIANT} tone="destructive" /> : null}
                  </span>
                </TableCell>
                <TableCell>{version.author.name}</TableCell>
                <TableCell className="text-muted-foreground tabular-nums">{format.date(version.createdAt, "medium")}</TableCell>
                <TableCell>
                  {version.approver && version.approvedAt ? (
                    <span className="grid">
                      <span>{version.approver.name}</span>
                      <span className="text-muted-foreground tabular-nums">{format.date(version.approvedAt, "medium")}</span>
                    </span>
                  ) : (
                    <span className="text-muted-foreground">–</span>
                  )}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
      <VariantDialog request={variant} onClose={() => setVariant(null)} />
      <CopyDialog request={copy} onClose={() => setCopy(null)} />
    </div>
  );
}
