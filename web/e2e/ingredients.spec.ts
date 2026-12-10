import { useScenario } from "./scenario";
import { PEOPLE, signedInAs } from "./session";
import { checkState, expect, test } from "./state";
import { ingredientId } from "./ids";

// US-02 US3 (FR-28, BR-05): the ingredient dictionary with the limit that applies per product type.
const names = (page: import("@playwright/test").Page) => page.getByRole("table", { name: "Słownik INCI" }).locator("tbody tr td:first-child");

test.beforeEach(async ({ page }) => {
  await signedInAs(page, PEOPLE.technologist);
});

test("the effective limits of the dictionary", async ({ page }) => {
  await page.goto("/ingredients");
  await expect(names(page)).toHaveCount(17);
  const row = (inci: string) => page.getByRole("row").filter({ has: page.getByRole("link", { name: inci, exact: true }) });
  await expect(row("Phenoxyethanol")).toContainText("0,800 %wewn.");
  await expect(row("Parfum")).toContainText("wg IFRA prawny");
  await expect(row("Aqua")).toContainText("bez ograniczeń");
  await expect(row("Ethylhexylglycerin")).toContainText("brak danych");
  await checkState(page, "ingredient list");
});

test("what waits for regulatory", async ({ page }) => {
  await page.goto("/ingredients");
  await expect(names(page)).toHaveCount(17);
  await page.locator('[aria-haspopup="menu"]').filter({ hasText: "Weryfikacja" }).click();
  await page.getByRole("menuitemcheckbox", { name: /Do weryfikacji/ }).click();
  await page.keyboard.press("Escape");
  await expect(names(page)).toHaveCount(8);
  await checkState(page, "to verify");
});

test("no ingredient matches", async ({ page }) => {
  await page.goto("/ingredients?q=XYZ");
  await expect(page.getByText("Brak wyników")).toBeVisible();
  await checkState(page, "no results");
});

test("the four limits of an ingredient", async ({ page }) => {
  await page.goto("/ingredients");
  await page.getByRole("link", { name: "Salicylic Acid" }).click();
  await expect(page).toHaveURL(`/ingredients/${ingredientId("Salicylic Acid")}`);
  await expect(page.getByRole("table", { name: "Limity składnika Salicylic Acid" }).locator("tbody tr")).toHaveCount(4);
  await expect(page.getByRole("link", { name: "S-013" })).toBeVisible();
  await checkState(page, "Salicylic Acid details");
});

test("the dictionary while loading", async ({ page }) => {
  await useScenario(page, { ingredients: "loading" });
  await page.goto("/ingredients");
  await expect(page.getByRole("table", { name: "Słownik INCI" })).toHaveAttribute("aria-busy", "true");
  await checkState(page, "list loading");
});

test("the dictionary when loading fails", async ({ page }) => {
  await useScenario(page, { ingredients: "error" });
  await page.goto("/ingredients");
  await expect(page.getByRole("button", { name: "Spróbuj ponownie" })).toBeVisible();
  await checkState(page, "list error");
});

test("an ingredient when loading fails", async ({ page }) => {
  await useScenario(page, { ingredient: "error" });
  await page.goto(`/ingredients/${ingredientId("Aqua")}`);
  await expect(page.getByText("Nie udało się wczytać składnika.")).toBeVisible();
  await checkState(page, "details error");
});
