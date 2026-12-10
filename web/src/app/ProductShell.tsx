import { FlaskConicalIcon, LogOutIcon, RotateCwIcon, UserRoundIcon } from "lucide-react";
import { type ReactNode, useCallback, useEffect, useState } from "react";
import { getFormula } from "@/api/formulas";
import { listUsers } from "@/api/session";
import { AppShell } from "@/components/blocks/app-shell";
import { useCurrentPath, useNavigateTo } from "@/components/blocks/navigation";
import { DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { toast } from "@/components/ui/toast";
import { type CurrentUser, hasRole, initialsOf, isMarketingViewer, type SamplePerson } from "@/domain/user";
import { GROUP_LABEL, roleLabelOf } from "@/lib/roles";
import { useSession } from "@/lib/session-context";
import { formulaIdOf, navFor, roleFor } from "./screens";

// The product's shell (US-01, FR-20): the menu holds only the screens the signed-in role may
// view. The person and the role are shown where the shell block keeps the account, in the
// sidebar footer, with a menu that switches to another sample person and signs out (the product
// owner's decision after review round 2: the company standard, not a second copy top right).

type People = { status: "loading" } | { status: "failed" } | { status: "ready"; users: SamplePerson[] };

/** What the account menu does: switch to another sample person, sign out. */
function useAccount(user: CurrentUser) {
  const { signIn, signOut } = useSession();
  const path = useCurrentPath();
  const navigateTo = useNavigateTo();
  const [people, setPeople] = useState<People>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    listUsers().then(
      (users) => current && setPeople({ status: "ready", users }),
      () => current && setPeople({ status: "failed" }),
    );
    return () => {
      current = false;
    };
  }, [attempt]);

  const reloadPeople = useCallback(() => {
    setPeople({ status: "loading" });
    setAttempt((n) => n + 1);
  }, []);

  async function switchTo(person: SamplePerson) {
    try {
      const next = await signIn(person.id);
      // Stay on the page when the new person may see it, otherwise open the formula list.
      const role = roleFor(path);
      let stays = role ? hasRole(next, role) : true;
      const formula = formulaIdOf(path);
      if (stays && formula && isMarketingViewer(next)) stays = (await getFormula(formula)) !== null;
      if (!stays) navigateTo("/formulas");
      toast.add({ title: `Zalogowano jako ${next.userName}`, type: "success" });
    } catch {
      toast.add({ title: "Nie udało się przełączyć osoby. Spróbuj ponownie.", type: "error" });
    }
  }

  async function leave() {
    navigateTo("/sign-in");
    try {
      await signOut();
    } catch {
      toast.add({ title: "Nie udało się wylogować. Spróbuj ponownie.", type: "error" });
    }
  }

  const others = people.status === "ready" ? people.users.filter((person) => person.id !== user.id) : [];
  return { people: people.status, others, reloadPeople, switchTo, leave };
}

type Account = ReturnType<typeof useAccount>;

/** The account menu's items: switch to another person, sign out. */
function AccountMenuItems({ account }: { account: Account }) {
  return (
    <>
      <DropdownMenuGroup>
        <DropdownMenuLabel>Przełącz osobę</DropdownMenuLabel>
        {account.people === "loading" ? <DropdownMenuItem disabled>Wczytywanie listy osób…</DropdownMenuItem> : null}
        {account.people === "failed" ? (
          <>
            <DropdownMenuItem disabled>Nie udało się wczytać listy osób.</DropdownMenuItem>
            <DropdownMenuItem onClick={account.reloadPeople}>
              <RotateCwIcon />
              Wczytaj ponownie
            </DropdownMenuItem>
          </>
        ) : null}
        {account.others.map((person) => (
          <DropdownMenuItem key={person.id} onClick={() => void account.switchTo(person)}>
            <UserRoundIcon />
            {person.userName} – {GROUP_LABEL[person.group]}
          </DropdownMenuItem>
        ))}
      </DropdownMenuGroup>
      <DropdownMenuSeparator />
      <DropdownMenuGroup>
        <DropdownMenuItem onClick={() => void account.leave()}>
          <LogOutIcon />
          Wyloguj
        </DropdownMenuItem>
      </DropdownMenuGroup>
    </>
  );
}

export function ProductShell({ user, children }: { user: CurrentUser; children: ReactNode }) {
  const account = useAccount(user);
  return (
    <AppShell
      appName="formula-maker"
      context={{ name: "Lumena Cosmetics", description: "Receptury R&D", icon: FlaskConicalIcon }}
      nav={navFor(user)}
      account={{ name: user.userName, email: roleLabelOf(user.roles), initials: initialsOf(user.userName), menu: <AccountMenuItems account={account} /> }}
    >
      {children}
    </AppShell>
  );
}
