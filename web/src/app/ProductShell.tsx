import { BookOpenIcon, FlaskConicalIcon, LogOutIcon, PackageIcon, UserRoundIcon } from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";
import { getFormula } from "@/api/formulas";
import { listUsers } from "@/api/session";
import { AppShell, type NavGroup } from "@/components/blocks/app-shell";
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
import { can, type Right, type User } from "@/domain/user";
import { ROLE_LABEL } from "@/lib/roles";
import { useSession } from "@/lib/session-context";

// The product's shell (US-01, FR-20): the menu holds only the screens the signed-in role may
// view; the person and the role are shown top right with an account menu that switches to
// another sample person (for demonstrations) and signs out.

/** The right a screen needs, by its address (as the guards of routes.tsx require). */
const SCREEN_RIGHTS: Array<{ path: string; right: Right }> = [
  { path: "/raw-materials", right: "rawMaterials.view" },
  { path: "/ingredients", right: "ingredients.view" },
  { path: "/formulas", right: "formulas.view" },
];

function rightFor(path: string): Right | undefined {
  return SCREEN_RIGHTS.find((screen) => path === screen.path || path.startsWith(`${screen.path}/`))?.right;
}

function navFor(user: User): NavGroup[] {
  const groups: NavGroup[] = [{ title: "Praca", items: [{ title: "Receptury", to: "/formulas", icon: FlaskConicalIcon }] }];
  const catalogue: NavGroup["items"] = [];
  if (can(user.role, "rawMaterials.view")) catalogue.push({ title: "Surowce", to: "/raw-materials", icon: PackageIcon });
  if (can(user.role, "ingredients.view")) catalogue.push({ title: "Słownik INCI", to: "/ingredients", icon: BookOpenIcon });
  if (catalogue.length) groups.push({ title: "Katalog", items: catalogue });
  return groups;
}

/** What the account menus do: switch to another sample person, sign out. */
function useAccount(user: User) {
  const { signIn, signOut } = useSession();
  const path = useCurrentPath();
  const navigateTo = useNavigateTo();
  const [people, setPeople] = useState<User[]>([]);

  useEffect(() => {
    let current = true;
    listUsers().then(
      (users) => current && setPeople(users),
      () => current && setPeople([]),
    );
    return () => {
      current = false;
    };
  }, []);

  async function switchTo(person: User) {
    try {
      const next = await signIn(person.id);
      // Stay on the page when the new person may see it, otherwise open the formula list.
      const right = rightFor(path);
      let stays = right ? can(next.role, right) : true;
      const formula = /^\/formulas\/(.+)$/.exec(path)?.[1];
      if (stays && formula && !can(next.role, "formulas.viewWork")) stays = (await getFormula(decodeURIComponent(formula))) !== null;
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

  return { others: people.filter((person) => person.id !== user.id), switchTo, leave };
}

function SignOutItem({ onSelect }: { onSelect: () => void }) {
  return (
    <DropdownMenuItem onClick={onSelect}>
      <LogOutIcon />
      Wyloguj
    </DropdownMenuItem>
  );
}

/** The person and the role, top right (US-01 grilling). */
function HeaderAccount({ user, account }: { user: User; account: ReturnType<typeof useAccount> }) {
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
        {account.others.length ? (
          <>
            <DropdownMenuGroup>
              <DropdownMenuLabel>Przełącz osobę</DropdownMenuLabel>
              {account.others.map((person) => (
                <DropdownMenuItem key={person.id} onClick={() => void account.switchTo(person)}>
                  <UserRoundIcon />
                  {person.name} – {ROLE_LABEL[person.role]}
                </DropdownMenuItem>
              ))}
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
          </>
        ) : null}
        <DropdownMenuGroup>
          <SignOutItem onSelect={() => void account.leave()} />
        </DropdownMenuGroup>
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
      nav={navFor(user)}
      account={{ name: user.name, email: ROLE_LABEL[user.role], initials: user.initials, menu: <SignOutItem onSelect={() => void account.leave()} /> }}
      actions={<HeaderAccount user={user} account={account} />}
    >
      {children}
    </AppShell>
  );
}
