import { PEOPLE, signedInAs } from "./session";
import { checkState, expect, test } from "./state";

// US-01 US2 (FR-20): the menu by role, screens of later steps, no access, the quick switch and
// signing out.
const sidebar = (page: import("@playwright/test").Page) => page.locator('[data-sidebar="sidebar"]');

test("regulatory opens the ingredient dictionary, in preparation", async ({ page }) => {
  await signedInAs(page, PEOPLE.regulatory);
  await page.goto("/formulas");
  await expect(sidebar(page).getByRole("link")).toHaveText(["Receptury", "Surowce", "Słownik INCI"]);
  await sidebar(page).getByRole("link", { name: "Słownik INCI" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Słownik INCI" })).toBeVisible();
  await expect(page.getByText("Ekran w przygotowaniu")).toBeVisible();
  await checkState(page, "ingredient dictionary in preparation");
});

test("marketing has only the formulas and no access to the raw materials", async ({ page }) => {
  await signedInAs(page, PEOPLE.marketing);
  await page.goto("/raw-materials");
  await expect(page.getByRole("heading", { level: 1, name: "Brak dostępu" })).toBeVisible();
  await expect(sidebar(page).getByRole("link")).toHaveText(["Receptury"]);
  await checkState(page, "no access");
  await page.getByRole("link", { name: "Przejdź do receptur" }).click();
  await expect(page).toHaveURL(/\/formulas$/);
});

test("the quick switch changes the person and signing out returns to the start screen", async ({ page }) => {
  await signedInAs(page, PEOPLE.regulatory);
  await page.goto("/raw-materials");
  await expect(page.getByRole("heading", { level: 1, name: "Surowce" })).toBeVisible();
  await page.locator("header").getByRole("button", { name: "Ewa Lis Regulatory" }).click();
  await expect(page.getByRole("menuitem", { name: "Julia Bąk – Marketing" })).toBeVisible();
  await checkState(page, "account menu open");
  await page.getByRole("menuitem", { name: "Julia Bąk – Marketing" }).click();
  await expect(page).toHaveURL(/\/formulas$/);
  await expect(page.locator("header").getByRole("button", { name: "Julia Bąk Marketing" })).toBeVisible();

  await page.locator("header").getByRole("button", { name: "Julia Bąk Marketing" }).click();
  await page.getByRole("menuitem", { name: "Wyloguj" }).click();
  await expect(page).toHaveURL(/\/sign-in$/);
  await expect(page.getByRole("button", { name: "Zaloguj się" })).toBeVisible();
});
