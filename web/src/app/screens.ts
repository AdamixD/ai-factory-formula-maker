import { BookOpenIcon, FlaskConicalIcon, PackageIcon } from "lucide-react";
import type { NavGroup } from "@/components/blocks/app-shell";
import { can, type Right, type Role } from "@/domain/user";

// The screens of the menu and the right each needs (FR-20): the one table the menu, the
// guards of routes.tsx and the quick switch read.
export const SCREENS = {
  formulas: { path: "/formulas", title: "Receptury", right: "formulas.view", group: "Praca", icon: FlaskConicalIcon },
  rawMaterials: { path: "/raw-materials", title: "Surowce", right: "rawMaterials.view", group: "Katalog", icon: PackageIcon },
  ingredients: { path: "/ingredients", title: "Słownik INCI", right: "ingredients.view", group: "Katalog", icon: BookOpenIcon },
} as const satisfies Record<string, { path: string; title: string; right: Right; group: string; icon: NavGroup["items"][number]["icon"] }>;

/** The menu of a role: only the screens it may view, in their groups. */
export function navFor(role: Role): NavGroup[] {
  const groups: NavGroup[] = [];
  for (const screen of Object.values(SCREENS)) {
    if (!can(role, screen.right)) continue;
    let group = groups.find((g) => g.title === screen.group);
    if (!group) {
      group = { title: screen.group, items: [] };
      groups.push(group);
    }
    group.items.push({ title: screen.title, to: screen.path, icon: screen.icon });
  }
  return groups;
}

/** The right the screen at `path` needs (its own address or one below it). */
export function rightFor(path: string): Right | undefined {
  return Object.values(SCREENS).find((screen) => path === screen.path || path.startsWith(`${screen.path}/`))?.right;
}

/** The formula number of a details address (/formulas/KN-07), if `path` is one. */
export function formulaNumberOf(path: string): string | undefined {
  const match = /^\/formulas\/([^/]+)$/.exec(path);
  return match?.[1] ? decodeURIComponent(match[1]) : undefined;
}
