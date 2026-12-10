import { PEOPLE, signedInAs } from "./session";
import { checkState, expect, springSettle, test } from "./state";
import { formulaId } from "./ids";

// The app shell block (spec 063 US1 AS3, US7 AS3 of ai-factory-core) in the product: navigation,
// breadcrumbs, the page title and the active item follow the route; the sidebar collapses to
// icons and becomes a sheet on narrow screens; an unknown address shows the not-found page inside
// the shell. Every test starts signed in as a technologist.
test.beforeEach(async ({ page }) => {
  await signedInAs(page, PEOPLE.technologist);
});

const sidebar = (page: import("@playwright/test").Page) => page.locator('[data-sidebar="sidebar"]');

test("navigation, breadcrumbs and the title follow the route", async ({ page }, testInfo) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/formulas$/);
  await expect(page).toHaveTitle("Receptury · formula-maker");
  await expect(page.locator("html")).toHaveClass(testInfo.project.name === "dark" ? /\bdark\b/ : /^(?!.*\bdark\b)/);
  await expect(page.locator('[data-sidebar="sidebar"] a[aria-current="page"]')).toHaveText("Receptury");

  await page.getByRole("link", { name: "KN-07" }).click();
  await expect(page).toHaveURL(`/formulas/${formulaId("KN-07")}`);
  await expect(page).toHaveTitle("Szczegóły receptury · formula-maker");
  const crumbs = page.getByRole("navigation", { name: "Ścieżka nawigacji" });
  await expect(crumbs.getByRole("link", { name: "Receptury", exact: true })).toBeVisible();
  await expect(crumbs.getByText("Szczegóły receptury")).toBeVisible();

  await sidebar(page).getByRole("link", { name: "Surowce" }).click();
  await expect(page).toHaveTitle("Surowce · formula-maker");
  await expect(page.getByRole("heading", { level: 1, name: "Surowce" })).toBeVisible();
  await checkState(page, "raw materials page");
});

test("the sidebar collapses to icons and keeps its labels as tooltips", async ({ page }) => {
  await page.goto("/formulas");
  await page.getByRole("button", { name: "Pokaż lub ukryj panel boczny", exact: true }).first().click();
  const panel = page.locator('[data-slot="sidebar"][data-state]');
  await expect(panel).toHaveAttribute("data-state", "collapsed");
  await page.waitForTimeout(await springSettle(page)); // the width settles on the spring
  await sidebar(page).getByRole("link", { name: "Słownik INCI" }).hover();
  await expect(page.locator('[data-slot="tooltip-content"]')).toHaveText("Słownik INCI");
  await checkState(page, "sidebar collapsed", { hover: true });
});

test("on a narrow screen the sidebar is a sheet", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/formulas");
  await page.getByRole("button", { name: "Pokaż lub ukryj panel boczny", exact: true }).first().click();
  const sheet = page.getByRole("dialog");
  await expect(sheet.getByRole("link", { name: "Surowce" })).toBeVisible();
  await checkState(page, "sidebar sheet");
  await sheet.getByRole("link", { name: "Surowce" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Surowce" })).toBeVisible();
});

test("an unknown address shows the not-found page inside the shell", async ({ page }) => {
  await page.goto("/reports/2026");
  await expect(page.getByText("Nie znaleziono strony")).toBeVisible();
  await expect(sidebar(page).getByRole("link", { name: "Receptury" })).toBeVisible();
  await checkState(page, "not found");
  await page.getByRole("link", { name: "Przejdź do strony startowej" }).click();
  await expect(page).toHaveURL(/\/formulas$/);
});

test("the mode toggle switches the colour mode for the session", async ({ page }, testInfo) => {
  await page.goto("/formulas");
  const html = page.locator("html");
  const dark = /\bdark\b/;
  const light = /^(?!.*\bdark\b)/;
  const startsDark = testInfo.project.name === "dark";
  await page.getByRole("button", { name: startsDark ? "Włącz tryb jasny" : "Włącz tryb ciemny" }).click();
  await expect(html).toHaveClass(startsDark ? light : dark);
  await page.reload();
  await expect(page.getByRole("button", { name: startsDark ? "Włącz tryb ciemny" : "Włącz tryb jasny" })).toBeVisible();
  await expect(html).toHaveClass(startsDark ? light : dark);
});

// Aesthetic rule E8 and UX-NAV-04: every interactive element shows a visible focus indicator.
test("keyboard focus is visible on every stop of the formula list", async ({ page }) => {
  await page.goto("/formulas");
  await expect(page.locator("tbody tr").first()).toContainText("BL-05");
  for (let step = 0; step < 25; step += 1) {
    await page.keyboard.press("Tab");
    // The focused element must look different from the same element without focus: its outline
    // or its ring (box-shadow) changes. A resting shadow alone does not count.
    // Both looks are read after the state transition (duration-instant) has settled.
    const visible = await page.evaluate(async () => {
      const element = document.activeElement as HTMLElement | null;
      if (!element || element === document.body) return true;
      const settle = () => new Promise((resolve) => setTimeout(resolve, 200));
      const look = () => {
        const style = getComputedStyle(element);
        return `${style.outlineStyle} ${style.outlineWidth} ${style.outlineColor} | ${style.boxShadow}`;
      };
      await settle();
      const focused = look();
      element.blur();
      await settle();
      const resting = look();
      element.focus({ focusVisible: true } as FocusOptions);
      return focused !== resting;
    });
    expect(visible, `focus indicator at stop ${step + 1}`).toBe(true);
  }
});
