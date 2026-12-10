import { PEOPLE, signedInAs } from "./session";
import { checkState, expect, test } from "./state";
import { formulaId } from "./ids";

// US-01 US4: "Szczegóły receptury" with the version history.
test("KN-07 with its versions, opened from the list", async ({ page }) => {
  await signedInAs(page, PEOPLE.technologist);
  await page.goto("/formulas");
  await page.getByRole("link", { name: "KN-07" }).click();
  await expect(page).toHaveURL(`/formulas/${formulaId("KN-07")}`);
  await expect(page).toHaveTitle("Szczegóły receptury · formula-maker");
  await expect(page.getByRole("heading", { level: 1, name: "KN-07 Krem nawilżający 50 ml" })).toBeVisible();
  const versions = page.getByRole("table", { name: "Wersje receptury KN-07" }).locator("tbody tr");
  await expect(versions).toHaveCount(4); // v3 B, v3 A, v2, v1 (US-06)
  await expect(versions.nth(0)).toContainText("Przesłana");
  await expect(versions.nth(1)).toContainText("Szkic");
  await expect(versions.nth(3)).toContainText("Zastąpiona");
  await checkState(page, "KN-07 details");
});

test("a version approved with a deviation", async ({ page }) => {
  await signedInAs(page, PEOPLE.head);
  await page.goto(`/formulas/${formulaId("KR-15")}`);
  await expect(page.getByText("Z odstępstwem", { exact: true })).toBeVisible();
  await checkState(page, "KR-15 details");
});

test("marketing sees only approved versions and no draft-only formula", async ({ page }) => {
  await signedInAs(page, PEOPLE.marketing);
  await page.goto(`/formulas/${formulaId("KN-07")}`);
  await expect(page.getByRole("table", { name: "Wersje receptury KN-07" }).locator("tbody tr")).toHaveCount(2);
  await checkState(page, "KN-07 details, marketing");
  await page.goto(`/formulas/${formulaId("TN-03")}`);
  await expect(page.getByText("Nie znaleziono strony")).toBeVisible();
});
