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
  await page.getByPlaceholder("Szukaj po numerze lub nazwie").fill("");
  await expect(numbers(page)).toHaveCount(8);

  await page.locator('[aria-haspopup="menu"]').filter({ hasText: "W toku" }).click(); // the filter, not the column header
  await page.getByRole("menuitemcheckbox", { name: /Przesłana/ }).click();
  await page.keyboard.press("Escape");
  await expect(numbers(page)).toHaveText(["ŻM-04"]);
  await checkState(page, "submitted versions");

  await page.reload();
  await expect(numbers(page)).toHaveText(["ŻM-04"]);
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
