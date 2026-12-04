import { PEOPLE, signedInAs } from "./session";
import { checkState, expect, test } from "./state";

// US-01 US3 (FR-05, FR-25): search and filters of the formula list, kept in the address.
test.beforeEach(async ({ page }) => {
  await signedInAs(page, PEOPLE.senior);
});

const numbers = (page: import("@playwright/test").Page) => page.getByRole("table", { name: "Receptury" }).locator("tbody tr td:first-child");

test("search by number and filters by the work in progress and the compliance flag", async ({ page }) => {
  await page.goto("/formulas");
  await expect(numbers(page)).toHaveCount(8);
  await page.getByPlaceholder("Szukaj po numerze lub nazwie").fill("KN");
  await expect(numbers(page)).toHaveText(["KN-07"]);
  await checkState(page, "search by number");
  await page.getByPlaceholder("Szukaj po numerze lub nazwie").fill("szampon");
  await expect(numbers(page)).toHaveText(["SZ-02"]);
  await page.getByPlaceholder("Szukaj po numerze lub nazwie").fill("");
  await expect(numbers(page)).toHaveCount(8);

  await page.locator('[aria-haspopup="menu"]').filter({ hasText: "W toku" }).click(); // the filter, not the column header
  await page.getByRole("menuitemcheckbox", { name: /Przesłana/ }).click();
  await page.keyboard.press("Escape");
  await expect(numbers(page)).toHaveText(["KN-07", "ŻM-04"]); // KN-07 by its submitted v3 B (US-06)
  await checkState(page, "submitted versions");

  await page.reload();
  await expect(numbers(page)).toHaveText(["KN-07", "ŻM-04"]);
});

test("only formulas no longer compliant with a limit", async ({ page }) => {
  await page.goto('/formulas?current=%5B%22not-compliant%22%5D');
  await expect(numbers(page)).toHaveText(["BL-05"]);
  await checkState(page, "not compliant");
});

test("no formula matches and the filters are cleared", async ({ page }) => {
  await page.goto("/formulas?q=XYZ");
  await expect(page.getByText("Brak wyników")).toBeVisible();
  await checkState(page, "no results");
  await page.getByRole("button", { name: "Wyczyść filtry" }).click();
  await expect(numbers(page)).toHaveCount(8);
});

test("the product type filter, chosen in its control", async ({ page }) => {
  await page.goto("/formulas");
  await expect(numbers(page)).toHaveCount(8);
  await page.locator('[aria-haspopup="menu"]').filter({ hasText: "Typ produktu" }).click();
  await page.getByRole("menuitemcheckbox", { name: /rinse-off/ }).click();
  await page.keyboard.press("Escape");
  await expect(numbers(page)).toHaveText(["ML-09", "SZ-02", "ŻM-04"]);
  await checkState(page, "rinse-off products");
});

// UX-FILTER-01 and UX-FILTER-03 on the product's list: an outdated address falls back to the
// defaults, and the search keeps reserved characters exactly.
test("an outdated address falls back to the defaults", async ({ page }) => {
  await page.goto('/formulas?work=%5B%22bogus%22%5D&page=9&size=7&sort=%25%25');
  await expect(numbers(page)).toHaveCount(8);
  await expect(page).toHaveURL(/\/formulas$/);
});

test("the search keeps reserved characters exactly", async ({ page }) => {
  await page.goto("/formulas");
  const text = "KN-07 & 50%/ml?#";
  await page.getByPlaceholder("Szukaj po numerze lub nazwie").fill(text);
  await expect(page.getByText("Brak wyników")).toBeVisible();
  await page.reload();
  await expect(page.getByPlaceholder("Szukaj po numerze lub nazwie")).toHaveValue(text);
});
