import { ActivityIcon, BoxesIcon, LayoutGridIcon, ListTodoIcon, LogOutIcon, SettingsIcon } from "lucide-react";
import type { ReactNode } from "react";
import { AppShell, type NavGroup } from "@/components/blocks/app-shell";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";

// The template's shell around the catalogue showcase (/catalogue). Core's baselines of
// e2e/catalogue.spec.ts capture the whole viewport, shell included, and a product may not change
// them, so the showcase keeps the shell it was rendered with: the same names, groups and person
// (specs/006-walking-skeleton/research.md R4). Its links lead into the product (distinct
// addresses keep one item current); the product's pages have their own shell (ProductShell).
const nav: NavGroup[] = [
  {
    title: "Operate",
    items: [
      { title: "Tasks", to: "/formulas", icon: ListTodoIcon },
      { title: "Activity", to: "/raw-materials", icon: ActivityIcon },
    ],
  },
  {
    title: "Administration",
    items: [
      { title: "Settings", to: "/ingredients", icon: SettingsIcon },
      { title: "UI catalogue", to: "/catalogue", icon: LayoutGridIcon },
    ],
  },
];

export function ReferenceShell({ children }: { children: ReactNode }) {
  return (
    <AppShell
      appName="Product"
      context={{ name: "Product", description: "Reference application", icon: BoxesIcon }}
      nav={nav}
      account={{
        name: "Anna Nowak",
        email: "anna.nowak@example.com",
        initials: "AN",
        menu: (
          <DropdownMenuItem>
            <LogOutIcon />
            Sign out
          </DropdownMenuItem>
        ),
      }}
    >
      {children}
    </AppShell>
  );
}
