import { CircleAlertIcon, FlaskConicalIcon, LogInIcon } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { listUsers } from "@/api/session";
import { useNavigateTo, useUrlState } from "@/components/blocks/navigation";
import { ErrorState, LoadingState } from "@/components/blocks/states";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { initialsOf, type SamplePerson } from "@/domain/user";
import { GROUP_LABEL } from "@/lib/roles";
import { useSession } from "@/lib/session-context";
import { signInSearch } from "./search";

// The start screen (US-01): like the company's single sign-on, "Zaloguj się" first, then the
// person. The prototype has no passwords; its people are samples (P3 decides the real sign-in).

function People({ onPick, pending }: { onPick: (person: SamplePerson) => void; pending: string | null }) {
  const [people, setPeople] = useState<SamplePerson[]>();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    listUsers().then(
      (users) => current && setPeople(users),
      () => current && setFailed(true),
    );
    return () => {
      current = false;
    };
  }, [attempt]);

  if (failed) {
    return (
      <ErrorState
        description="Nie udało się wczytać listy osób."
        onRetry={() => {
          setFailed(false);
          setPeople(undefined);
          setAttempt((n) => n + 1);
        }}
      />
    );
  }
  if (!people) return <LoadingState rows={7} label="Wczytywanie listy osób" />;
  return (
    <ul aria-label="Osoby" className="flex flex-col gap-2">
      {people.map((person) => (
        <li key={person.id}>
          <Button
            variant="outline"
            className="h-auto w-full justify-start gap-3 py-2"
            disabled={pending !== null}
            onClick={() => onPick(person)}
          >
            <Avatar className="size-8" aria-hidden>
              <AvatarFallback>{initialsOf(person.userName)}</AvatarFallback>
            </Avatar>
            <span className="grid text-left">
              <span className="font-medium">{person.userName}</span>
              <span className="text-xs text-muted-foreground">{GROUP_LABEL[person.group]}</span>
            </span>
            {pending === person.id ? <span className="ml-auto text-xs text-muted-foreground">Logowanie…</span> : null}
          </Button>
        </li>
      ))}
    </ul>
  );
}

export function SignInPage() {
  const { signIn } = useSession();
  const navigateTo = useNavigateTo();
  const [{ redirect }] = useUrlState(signInSearch);
  const [picking, setPicking] = useState(false);
  const [pending, setPending] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    document.title = "Logowanie · formula-maker";
  }, []);

  const pick = useCallback(
    async (person: SamplePerson) => {
      setPending(person.id);
      setFailed(false);
      try {
        await signIn(person.id);
        navigateTo(redirect || "/formulas");
      } catch {
        setPending(null);
        setFailed(true); // kept on the card until the next attempt (UX-FEED-02)
      }
    },
    [signIn, navigateTo, redirect],
  );

  return (
    <main className="flex min-h-screen items-start justify-center bg-muted p-6 pt-24 text-foreground">
      <Card className="w-full max-w-md">
        <CardHeader>
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <FlaskConicalIcon className="size-5" />
            </span>
            <div className="grid">
              <span className="font-semibold">formula-maker</span>
              <span className="text-muted-foreground">Lumena Cosmetics · Receptury R&D</span>
            </div>
          </div>
          <h1 className="pt-4 text-xl font-semibold">Logowanie</h1>
          <CardDescription>
            {picking ? "Wybierz osobę, którą chcesz się zalogować." : "Zaloguj się kontem firmowym, aby otworzyć receptury."}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {picking ? (
            <>
              {failed ? (
                <Alert variant="destructive">
                  <CircleAlertIcon />
                  <AlertTitle>Nie udało się zalogować</AlertTitle>
                  <AlertDescription>Wybierz osobę jeszcze raz.</AlertDescription>
                </Alert>
              ) : null}
              <People onPick={(person) => void pick(person)} pending={pending} />
              <p className="text-xs text-muted-foreground">Prototyp: logowanie bez hasła, osoby są przykładowe.</p>
            </>
          ) : (
            <Button size="lg" onClick={() => setPicking(true)}>
              <LogInIcon data-icon="inline-start" />
              Zaloguj się
            </Button>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
