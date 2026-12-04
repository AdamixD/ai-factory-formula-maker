import { CircleAlertIcon, MessageSquareWarningIcon } from "lucide-react";
import { StatusBadge } from "@/components/blocks/data-table";
import { useFormat } from "@/components/blocks/i18n";
import { LoadingState } from "@/components/blocks/states";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { isEditor, pendingDeviations, returnComment, submissionRefusal } from "@/domain/approval";
import { fromThousandths } from "@/domain/composition";
import { can, type User } from "@/domain/user";
import { percentText } from "@/lib/limit-terms";
import { DEVIATION_STATE, FOUR_EYES, FOUR_EYES_DEVIATION, VERSION_STATE } from "./labels";
import { type Approval as ApprovalState, blockText, submissionText } from "./useApproval";

// The section "Zatwierdzanie" above "Skład" (US-05; spec FR-001; Clarifications 1, 4, 6): the
// chosen version's state, the last return comment of a draft, what still blocks its approval, the
// deviation requests waiting for the head of R&D and the actions the signed-in person may take.

export function Approval({ approval, user }: { approval: ApprovalState; user: User | null }) {
  const format = useFormat();
  const { version, may, total, blocks, checks, refusal, ready } = approval;
  if (!version) return null;
  const open = version.state === "draft" || version.state === "submitted";
  const returned = returnComment(version);
  const pending = pendingDeviations(version);
  const warnings = checks.filter((c) => c.warning).length;
  const submitted = [...version.history].reverse().find((e) => e.type === "submitted");
  const editorReviewer = Boolean(user && version.state === "submitted" && can(user.role, "formulas.review") && isEditor(user, version));
  const editorDecider = Boolean(user && pending.length > 0 && can(user.role, "deviations.decide") && isEditor(user, version));
  const totalRefusal = total && version.state === "draft" ? submissionRefusal(total) : null;

  const summary =
    version.state === "draft"
      ? `Szkic – autor: ${version.author.name}.`
      : version.state === "submitted"
        ? `Przesłana${submitted ? ` ${format.date(submitted.at, "medium")}` : ""} przez ${version.author.name}; czeka na decyzję recenzenta.`
        : version.state === "approved"
          ? `Zatwierdzona ${version.approvedAt ? format.date(version.approvedAt, "medium") : ""} przez ${version.approver?.name ?? "–"}; tylko do odczytu.`
          : "Zastąpiona nowszą zatwierdzoną wersją; tylko do odczytu.";

  const needs = [
    ...(totalRefusal ? [submissionText(format, totalRefusal.total)] : []),
    ...blocks.map((block) => blockText(format, block)),
    ...(warnings > 0 ? [`${warnings} ${warnings === 1 ? "ostrzeżenie" : warnings < 5 ? "ostrzeżenia" : "ostrzeżeń"} do potwierdzenia przez zatwierdzającego.`] : []),
  ];

  return (
    <div className="grid gap-4">
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <StatusBadge {...VERSION_STATE[version.state]} />
        <span>
          v{version.version}: {summary}
        </span>
      </p>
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
          {!ready ? (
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
                  <span className="tabular-nums">{percentText(format, fromThousandths(deviation.total))}</span>
                  <span className="text-muted-foreground">
                    {deviation.requestedBy.name}, {format.date(deviation.requestedAt, "medium")}
                  </span>
                </span>
                <span className="whitespace-pre-line">{deviation.justification}</span>
                {approval.deviation.accept && approval.deviation.reject ? (
                  <span className="flex flex-wrap gap-2">
                    <Button onClick={() => approval.deviation.accept?.(deviation.inci)}>Przyjmij</Button>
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
      {editorReviewer ? <p className="text-muted-foreground">{FOUR_EYES}</p> : null}
      {editorDecider ? <p className="text-muted-foreground">{FOUR_EYES_DEVIATION}</p> : null}
      {refusal ? (
        <Alert variant="destructive">
          <CircleAlertIcon />
          <AlertTitle>Nie można wykonać działania</AlertTitle>
          <AlertDescription>{refusal}</AlertDescription>
        </Alert>
      ) : null}
      {may.author && version.state === "draft" ? (
        <div>
          <Button onClick={approval.submit}>Prześlij do zatwierdzenia</Button>
        </div>
      ) : null}
      {may.author && version.state === "submitted" ? (
        <div>
          <Button variant="outline" onClick={approval.withdraw}>
            Wycofaj
          </Button>
        </div>
      ) : null}
      {may.review ? (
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
