import { BookOpenIcon, FlaskConicalIcon, PackageIcon } from "lucide-react";
import type { NavGroup } from "@/components/blocks/app-shell";
import { type CurrentUser, hasRole, type Role } from "@/domain/user";

// The screens of the menu and the application role each needs (FR-20, ADR-0002): the one table the menu, the
// guards of routes.tsx and the quick switch read.
export const SCREENS = {
  formulas: { path: "/formulas", title: "Receptury", role: "Formula.Viewer", group: "Praca", icon: FlaskConicalIcon },
  rawMaterials: { path: "/raw-materials", title: "Surowce", role: "RawMaterial.Reader", group: "Katalog", icon: PackageIcon },
  ingredients: { path: "/ingredients", title: "Słownik INCI", role: "Ingredient.Reader", group: "Katalog", icon: BookOpenIcon },
} as const satisfies Record<string, { path: string; title: string; role: Role; group: string; icon: NavGroup["items"][number]["icon"] }>;

/** The menu of a user: only the screens their roles may view, in their groups. */
export function navFor(user: Pick<CurrentUser, "roles">): NavGroup[] {
  const groups: NavGroup[] = [];
  for (const screen of Object.values(SCREENS)) {
    if (!hasRole(user, screen.role)) continue;
    let group = groups.find((g) => g.title === screen.group);
    if (!group) {
      group = { title: screen.group, items: [] };
      groups.push(group);
    }
    group.items.push({ title: screen.title, to: screen.path, icon: screen.icon });
  }
  return groups;
}

/** The role the screen at `path` needs (its own address or one below it). */
export function roleFor(path: string): Role | undefined {
  return Object.values(SCREENS).find((screen) => path === screen.path || path.startsWith(`${screen.path}/`))?.role;
}

/** The formula id of a details address (/formulas/<id>), if `path` is one. */
export function formulaIdOf(path: string): string | undefined {
  const match = /^\/formulas\/([^/]+)$/.exec(path);
  return match?.[1] ? decodeURIComponent(match[1]) : undefined;
}
