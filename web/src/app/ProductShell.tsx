import { FlaskConicalIcon, LogOutIcon, RotateCwIcon, UserRoundIcon } from "lucide-react";
import { type ReactNode, useCallback, useEffect, useState } from "react";
import { getFormula } from "@/api/formulas";
import { listUsers } from "@/api/session";
import { AppShell } from "@/components/blocks/app-shell";
import { useCurrentPath, useNavigateTo } from "@/components/blocks/navigation";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "@/components/ui/toast";
import { can, type User } from "@/domain/user";
import { ROLE_LABEL } from "@/lib/roles";
import { useSession } from "@/lib/session-context";
import { formulaNumberOf, navFor, rightFor } from "./screens";

// The product's shell (US-01, FR-20): the menu holds only the screens the signed-in role may
// view. The person and the role are shown top right, as the product owner asked, with the
// account menu; the shell block also shows the person in the sidebar footer, with the same
// menu, so both places offer the same actions.

type People = { status: "loading" } | { status: "failed" } | { status: "ready"; users: User[] };

/** What the account menu does: switch to another sample person, sign out. */
function useAccount(user: User) {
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

  async function switchTo(person: User) {
    try {
      const next = await signIn(person.id);
      // Stay on the page when the new person may see it, otherwise open the formula list.
      const right = rightFor(path);
      let stays = right ? can(next.role, right) : true;
      const formula = formulaNumberOf(path);
      if (stays && formula && !can(next.role, "formulas.viewWork")) stays = (await getFormula(formula)) !== null;
      if (!stays) navigateTo("/formulas");
      toast.add({ title: `Zalogowano jako ${next.name}`, type: "success" });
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

/** The account menu's items, the same in the header and in the sidebar footer. */
function AccountMenuItems({ account }: { account: Account }) {
  return (
    <>
      <DropdownMenuGroup>
        <DropdownMenuLabel>Przełącz osobę</DropdownMenuLabel>
        {account.people === "failed" ? (
          <DropdownMenuItem onClick={account.reloadPeople}>
            <RotateCwIcon />
            Nie udało się wczytać listy osób – wczytaj ponownie
          </DropdownMenuItem>
        ) : (
          account.others.map((person) => (
            <DropdownMenuItem key={person.id} onClick={() => void account.switchTo(person)}>
              <UserRoundIcon />
              {person.name} – {ROLE_LABEL[person.role]}
            </DropdownMenuItem>
          ))
        )}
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

/** The person and the role, top right (US-01 grilling). */
function HeaderAccount({ user, account }: { user: User; account: Account }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost" className="h-auto gap-2 py-1" />}>
        <Avatar className="size-6" aria-hidden>
          <AvatarFallback className="text-xs">{user.initials}</AvatarFallback>
        </Avatar>
        <span className="grid text-left">
          <span className="font-medium">{user.name}</span>
          <span className="text-xs text-muted-foreground">{ROLE_LABEL[user.role]}</span>
        </span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-64">
        <AccountMenuItems account={account} />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function ProductShell({ user, children }: { user: User; children: ReactNode }) {
  const account = useAccount(user);
  return (
    <AppShell
      appName="formula-maker"
      context={{ name: "Lumena Cosmetics", description: "Receptury R&D", icon: FlaskConicalIcon }}
      nav={navFor(user.role)}
      account={{ name: user.name, email: ROLE_LABEL[user.role], initials: user.initials, menu: <AccountMenuItems account={account} /> }}
      actions={<HeaderAccount user={user} account={account} />}
    >
      {children}
    </AppShell>
  );
}
