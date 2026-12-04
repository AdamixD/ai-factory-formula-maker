import { CircleAlertIcon, InfoIcon, MessageSquareWarningIcon } from "lucide-react";
import { StatusBadge } from "@/components/blocks/data-table";
import { useFormat } from "@/components/blocks/i18n";
import { LoadingState } from "@/components/blocks/states";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { isEditor, pendingDeviations, returnComment, submissionRefusal } from "@/domain/approval";
import { versionName } from "@/domain/formula";
import { can, type User } from "@/domain/user";
import { blockText, FOUR_EYES, FOUR_EYES_DEVIATION, percentOfThousandths, submissionRefusalText, warningsText } from "@/lib/approval-terms";
import { DEVIATION_STATE, selectedName, VERSION_STATE } from "./labels";
import type { Approval as ApprovalState } from "./useApproval";

// The section "Zatwierdzanie" above "Skład" (US-05; spec FR-001; Clarifications 1, 4, 6): the
// chosen version's state, the last return comment of a draft, what still blocks its approval, the
// deviation requests waiting for the head of R&D and the actions the signed-in person may take.
// A variant not selected names the variant approved instead (US-06, Clarification 5).
// The version's main action is the only primary button; deviation decisions are secondary
// (UX-ACT-01).

export function Approval({ approval, user }: { approval: ApprovalState; user: User | null }) {
  const format = useFormat();
  const { version, may, total, blocks, checks, refusal, ready, failed } = approval;
  if (!version) return null;
  const open = version.state === "draft" || version.state === "submitted";
  const returned = returnComment(version);
  const pending = pendingDeviations(version);
  const warnings = checks.filter((c) => c.warning).length;
  const submitted = [...version.history].reverse().find((e) => e.type === "submitted");
  // Everyone who sees a submitted version and may not approve it learns why (BR-09).
  const fourEyes = version.state === "submitted" && !may.review;
  const editorDecider = Boolean(user && pending.length > 0 && can(user.role, "deviations.decide") && isEditor(user, version));
  const totalRefusal = total && version.state === "draft" ? submissionRefusal(total) : null;

  // The badge carries the state; the sentence the version, the person and the date.
  const name = versionName(version);
  const closure = version.state === "not_selected" ? [...version.history].reverse().find((e) => e.type === "not-selected") : undefined;
  const summary =
    version.state === "draft"
      ? `${name} · autor: ${version.author.name}`
      : version.state === "submitted"
        ? `${name} · ${version.author.name}${submitted ? ` · ${format.date(submitted.at, "medium")}` : ""} · czeka na decyzję recenzenta`
        : version.state === "approved"
          ? `${name} · zatwierdzenie: ${version.approver?.name ?? "–"}${version.approvedAt ? ` · ${format.date(version.approvedAt, "medium")}` : ""} · tylko do odczytu`
          : version.state === "not_selected"
            ? `${name} · autor: ${version.author.name} · tylko do odczytu`
            : `${name} · obowiązuje nowsza zatwierdzona wersja · tylko do odczytu`;

  const needs = [
    ...(totalRefusal ? [submissionRefusalText(totalRefusal.total)] : []),
    ...blocks.map(blockText),
    ...(warnings > 0 ? [warningsText(warnings)] : []),
  ];

  return (
    <div className="grid gap-4">
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <StatusBadge {...VERSION_STATE[version.state]} />
        <span>{summary}</span>
      </p>
      {closure?.type === "not-selected" ? (
        // The author of a variant not selected learns which variant was approved and by whom (Clarification 5).
        <Alert>
          <InfoIcon />
          <AlertTitle>Wariant niewybrany</AlertTitle>
          <AlertDescription>
            Zatwierdzono {selectedName(closure.selected)}: {closure.by.name}, {format.date(closure.at, "medium")}. Ten wariant zostaje w historii tylko do odczytu.
          </AlertDescription>
        </Alert>
      ) : null}
      {returned ? (
        <Alert>
          <MessageSquareWarningIcon />
          <AlertTitle>
            Zwrócona do poprawy {format.date(returned.at, "medium")} – {returned.by.name}
          </AlertTitle>
          <AlertDescription>{returned.comment}</AlertDescription>
        </Alert>
      ) : null}
      {open ? (
        <div className="grid gap-1">
          <h3 className="font-medium">Do zatwierdzenia</h3>
          {failed ? (
            <p className="text-muted-foreground">Nie udało się sprawdzić, co blokuje zatwierdzenie, bo skład się nie wczytał. Wczytaj go ponownie w sekcji „Skład”.</p>
          ) : !ready ? (
            <LoadingState rows={2} label="Sprawdzanie, co blokuje zatwierdzenie" />
          ) : needs.length > 0 ? (
            <ul className="grid list-disc gap-1 pl-5">
              {needs.map((need) => (
                <li key={need}>{need}</li>
              ))}
            </ul>
          ) : (
            <p className="text-muted-foreground">Nic nie blokuje zatwierdzenia.</p>
          )}
        </div>
      ) : null}
      {open && pending.length > 0 ? (
        <div className="grid gap-2">
          <h3 className="font-medium">Odstępstwa do decyzji kierownika R&D</h3>
          <ul className="grid gap-3">
            {pending.map((deviation) => (
              <li key={deviation.inci} className="grid gap-2">
                <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <StatusBadge {...DEVIATION_STATE.pending} />
                  <span className="font-medium">{deviation.inci}</span>
                  <span className="tabular-nums">{percentOfThousandths(deviation.total)}</span>
                  <span className="text-muted-foreground">
                    {deviation.requestedBy.name}, {format.date(deviation.requestedAt, "medium")}
                  </span>
                </span>
                <span className="whitespace-pre-line">{deviation.justification}</span>
                {approval.deviation.accept && approval.deviation.reject ? (
                  <span className="flex flex-wrap gap-2">
                    <Button variant="outline" onClick={() => approval.deviation.accept?.(deviation.inci)}>
                      Przyjmij
                    </Button>
                    <Button variant="outline" onClick={() => approval.deviation.reject?.(deviation.inci)}>
                      Odrzuć
                    </Button>
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {fourEyes ? <p className="text-muted-foreground">{FOUR_EYES}</p> : null}
      {editorDecider ? <p className="text-muted-foreground">{FOUR_EYES_DEVIATION}</p> : null}
      {refusal ? (
        <Alert variant="destructive">
          <CircleAlertIcon />
          <AlertTitle>Nie można wykonać działania</AlertTitle>
          <AlertDescription>{refusal}</AlertDescription>
        </Alert>
      ) : null}
      {(may.author && version.state === "draft" && !failed) || may.discard ? (
        <div className="flex flex-wrap gap-2">
          {may.author && version.state === "draft" && !failed ? <Button onClick={approval.submit}>Prześlij do zatwierdzenia</Button> : null}
          {/* The author discards their own draft variant (US-09, FR-35). */}
          {/* Destructive: it deletes the composition and may discard the formula (UX-ACT-02). */}
          {may.discard ? (
            <Button variant="destructive" onClick={approval.discard}>
              Odrzuć wariant
            </Button>
          ) : null}
        </div>
      ) : null}
      {/* Another technologist takes over a draft variant (US-09, FR-23). */}
      {may.takeOver ? (
        <div>
          <Button variant="outline" onClick={approval.takeOver}>
            Przejmij wariant
          </Button>
        </div>
      ) : null}
      {may.author && version.state === "submitted" ? (
        <div>
          <Button variant="outline" onClick={approval.withdraw}>
            Wycofaj
          </Button>
        </div>
      ) : null}
      {may.review && !failed ? (
        <div className="flex flex-wrap gap-2">
          <Button onClick={approval.approve}>Zatwierdź</Button>
          <Button variant="outline" onClick={approval.giveBack}>
            Zwróć
          </Button>
        </div>
      ) : null}
    </div>
  );
}
