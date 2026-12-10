import { CircleAlertIcon, InfoIcon, MessageSquareWarningIcon } from "lucide-react";
import { StatusBadge } from "@/components/blocks/data-table";
import { useFormat } from "@/components/blocks/i18n";
import { LoadingState } from "@/components/blocks/states";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { isEditor, pendingDeviations, returnComment, submissionRefusal } from "@/domain/approval";
import { isOpen, versionName } from "@/domain/formula";
import { type CurrentUser, hasRole } from "@/domain/user";
import { blockText, FOUR_EYES, FOUR_EYES_DEVIATION, percentOfShare, submissionRefusalText, warningsText } from "@/lib/approval-terms";
import { DEVIATION_STATE, selectedName, VERSION_STATE } from "./labels";
import type { Approval as ApprovalState } from "./useApproval";

// The section "Zatwierdzanie" above "Skład" (US-05; spec FR-001; Clarifications 1, 4, 6): the
// chosen version's state, the last return comment of a draft, what still blocks its approval, the
// deviation requests waiting for the head of R&D and the actions the signed-in person may take.
// A variant not selected names the variant approved instead (US-06, Clarification 5).
// The version's main action is the only primary button; deviation decisions are secondary
// (UX-ACT-01).

export function Approval({ approval, user, formula }: { approval: ApprovalState; user: CurrentUser | null; formula: { versions: Parameters<typeof selectedName>[1]["versions"] } }) {
  const format = useFormat();
  const { version, may, total, blocks, checks, refusal, ready, failed } = approval;
  if (!version) return null;
  const open = isOpen(version);
  const state = version.versionStatusCode;
  const returned = returnComment(version);
  const pending = pendingDeviations(version);
  const warnings = checks.filter((c) => c.limitWarningCode).length;
  const submitted = [...version.history].reverse().find((e) => e.versionEventTypeCode === "submitted");
  // Everyone who sees a submitted version and may not approve it learns why (BR-09).
  const fourEyes = state === "submitted" && !may.review;
  const editorDecider = Boolean(user && pending.length > 0 && hasRole(user, "Deviation.Decider") && isEditor(user, version));
  const totalRefusal = total && state === "draft" ? submissionRefusal(total) : null;

  // The badge carries the state; the sentence the version, the person and the date.
  const name = versionName(version);
  const closure = state === "not_selected" ? [...version.history].reverse().find((e) => e.versionEventTypeCode === "not_selected") : undefined;
  const summary =
    state === "draft"
      ? `${name} · autor: ${version.author.userName}`
      : state === "submitted"
        ? `${name} · ${version.author.userName}${submitted ? ` · ${format.date(submitted.eventTs, "medium")}` : ""} · czeka na decyzję recenzenta`
        : state === "approved"
          ? `${name} · zatwierdzenie: ${version.approvedBy?.userName ?? "–"}${version.approvalTs ? ` · ${format.date(version.approvalTs, "medium")}` : ""} · tylko do odczytu`
          : state === "not_selected"
            ? `${name} · autor: ${version.author.userName} · tylko do odczytu`
            : `${name} · obowiązuje nowsza zatwierdzona wersja · tylko do odczytu`;

  const needs = [
    ...(totalRefusal ? [submissionRefusalText(totalRefusal.totalSharePct)] : []),
    ...blocks.map(blockText),
    ...(warnings > 0 ? [warningsText(warnings)] : []),
  ];

  return (
    <div className="grid gap-4">
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <StatusBadge {...VERSION_STATE[state]} />
        <span>{summary}</span>
      </p>
      {closure?.relatedFormulaVersion ? (
        // The author of a variant not selected learns which variant was approved and by whom (Clarification 5).
        <Alert>
          <InfoIcon />
          <AlertTitle>Wariant niewybrany</AlertTitle>
          <AlertDescription>
            Zatwierdzono {selectedName(closure.relatedFormulaVersion, formula)}: {closure.performedBy.userName}, {format.date(closure.eventTs, "medium")}. Ten wariant zostaje w historii tylko do odczytu.
          </AlertDescription>
        </Alert>
      ) : null}
      {returned ? (
        <Alert>
          <MessageSquareWarningIcon />
          <AlertTitle>
            Zwrócona do poprawy {format.date(returned.eventTs, "medium")} – {returned.performedBy.userName}
          </AlertTitle>
          <AlertDescription>{returned.commentDesc}</AlertDescription>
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
              <li key={deviation.id} className="grid gap-2">
                <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <StatusBadge {...DEVIATION_STATE.pending} />
                  <span className="font-medium">{deviation.inciName}</span>
                  <span className="tabular-nums">{percentOfShare(deviation.ingredientTotalSharePct)}</span>
                  <span className="text-muted-foreground">
                    {deviation.requestedBy.userName}, {format.date(deviation.requestTs, "medium")}
                  </span>
                </span>
                <span className="whitespace-pre-line">{deviation.justificationDesc}</span>
                {approval.deviation.accept && approval.deviation.reject ? (
                  <span className="flex flex-wrap gap-2">
                    <Button variant="outline" onClick={() => approval.deviation.accept?.(deviation.inciName)}>
                      Przyjmij
                    </Button>
                    <Button variant="outline" onClick={() => approval.deviation.reject?.(deviation.inciName)}>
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
      {(may.author && state === "draft" && !failed) || may.discard ? (
        <div className="flex flex-wrap gap-2">
          {may.author && state === "draft" && !failed ? <Button onClick={approval.submit}>Prześlij do zatwierdzenia</Button> : null}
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
      {may.author && state === "submitted" ? (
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
