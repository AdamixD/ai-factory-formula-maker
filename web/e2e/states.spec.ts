import type { Page } from "@playwright/test";
import { checkState, expect, test } from "./state";
import { useScenario } from "./scenario";
import { PEOPLE, signedInAs } from "./session";
import { formulaId } from "./ids";

// The states of the UX standard as the product's pages compose them (spec 063 FR-010, SC-002 of
// ai-factory-core): the formula list loading, failing and empty, the details of a formula
// loading and failing, the person picker failing, a failed sign-in and the account menu when the
// list of people cannot be loaded, each scanned by axe in light and dark mode, in Polish. The
// mocks hang, fail or answer nothing on request (src/mocks/scenario.ts). The not-found view in
// the shell is scanned in shell.spec.ts.

async function listOpened(page: Page, person: string = PEOPLE.technologist) {
  await signedInAs(page, person);
  await page.goto("/formulas");
}

test("the formula list while loading", async ({ page }) => {
  await useScenario(page, { formulas: "loading" });
  await listOpened(page);
  await expect(page.getByRole("table", { name: "Receptury" })).toHaveAttribute("aria-busy", "true");
  await expect(page.getByRole("status").filter({ hasText: "Wczytywanie" })).toBeAttached();
  await checkState(page, "formula list loading");
});

test("the formula list when loading fails, in Polish", async ({ page }) => {
  await useScenario(page, { formulas: "error" });
  await listOpened(page);
  await expect(page.getByRole("alert")).toContainText("Nie udało się wczytać danych. Wyszukiwanie i filtry zostały zachowane.");
  await expect(page.getByRole("button", { name: "Spróbuj ponownie" })).toBeVisible();
  await checkState(page, "formula list error");
});

test("the formula list without any formula", async ({ page }) => {
  await useScenario(page, { formulas: "empty" });
  await listOpened(page);
  await expect(page.getByText("Nie ma jeszcze receptur")).toBeVisible();
  await checkState(page, "formula list empty");
});

test("the formula list without any approved formula, for marketing", async ({ page }) => {
  await useScenario(page, { formulas: "empty" });
  await listOpened(page, PEOPLE.marketing);
  await expect(page.getByText("Receptury pojawią się tutaj, gdy zostaną zatwierdzone.")).toBeVisible();
  await checkState(page, "formula list empty, marketing");
});

test("the details of a formula while loading", async ({ page }) => {
  await useScenario(page, { formula: "loading" });
  await signedInAs(page, PEOPLE.technologist);
  await page.goto(`/formulas/${formulaId("KN-07")}`);
  await expect(page.getByRole("status", { name: "Wczytywanie receptury" })).toBeAttached();
  await checkState(page, "formula loading");
});

test("the details of a formula when loading fails", async ({ page }) => {
  await useScenario(page, { formula: "error" });
  await signedInAs(page, PEOPLE.technologist);
  await page.goto(`/formulas/${formulaId("KN-07")}`);
  await expect(page.getByRole("alert")).toContainText("Nie udało się wczytać receptury.");
  await checkState(page, "formula error");
});

test("the person picker when the list of people cannot be loaded", async ({ page }) => {
  await useScenario(page, { users: "error" });
  await page.goto("/sign-in");
  await page.getByRole("button", { name: "Zaloguj się" }).click();
  await expect(page.getByRole("alert")).toContainText("Nie udało się wczytać listy osób.");
  await checkState(page, "person picker error");
});

test("the start screen when signing in fails", async ({ page }) => {
  await useScenario(page, { session: "error" });
  await page.goto("/sign-in");
  await page.getByRole("button", { name: "Zaloguj się" }).click();
  await page.getByRole("list", { name: "Osoby" }).getByRole("button", { name: /Anna Kowal/ }).click();
  await expect(page.getByRole("alert")).toContainText("Nie udało się zalogować");
  await checkState(page, "sign-in failed");
});

test("the account menu when the list of people cannot be loaded", async ({ page }) => {
  await useScenario(page, { users: "error" });
  await listOpened(page, PEOPLE.regulatory);
  await page.getByRole("button", { name: /Ewa Lis/ }).click();
  await expect(page.getByRole("menuitem", { name: "Wczytaj ponownie" })).toBeVisible();
  await checkState(page, "account menu, people failed");
});
