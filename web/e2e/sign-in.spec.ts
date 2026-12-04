import { checkState, expect, test } from "./state";

// US-01 US1 (FR-05, FR-20, FR-21): the start screen, the person picker, the formula list as a
// technologist and as marketing.
test("a technologist signs in and sees every formula with the work in progress", async ({ page }) => {
  await page.goto("/formulas");
  await expect(page).toHaveURL(/\/sign-in\?redirect=%2Fformulas$/);
  await expect(page).toHaveTitle("Logowanie · formula-maker");
  await expect(page.getByRole("button", { name: "Zaloguj się" })).toBeVisible();
  await checkState(page, "start screen");

  await page.getByRole("button", { name: "Zaloguj się" }).click();
  const people = page.getByRole("list", { name: "Osoby" });
  await expect(people.getByRole("button")).toHaveCount(7);
  await checkState(page, "person picker");

  await people.getByRole("button", { name: /Tomasz Wróbel/ }).click();
  await expect(page).toHaveURL(/\/formulas$/);
  await expect(page.getByRole("button", { name: /Tomasz Wróbel/ })).toBeVisible();
  const table = page.getByRole("table", { name: "Receptury" });
  await expect(table.locator("tbody tr")).toHaveCount(8);
  const kn07 = table.locator("tbody tr").filter({ hasText: "KN-07" });
  await expect(kn07).toContainText("v2Zatwierdzona");
  await expect(kn07).toContainText("v3: 2 wariantyPrzesłana"); // v3 A and v3 B (US-06)
  await expect(table.locator("tbody tr").filter({ hasText: "BL-05" })).toContainText("Niezgodna z aktualnym limitem");
  await checkState(page, "formula list, technologist");
});

test("marketing sees only approved formulas without the work in progress", async ({ page }) => {
  await page.goto("/sign-in");
  await page.getByRole("button", { name: "Zaloguj się" }).click();
  await page.getByRole("list", { name: "Osoby" }).getByRole("button", { name: /Julia Bąk/ }).click();
  const table = page.getByRole("table", { name: "Receptury" });
  await expect(table.locator("tbody tr")).toHaveCount(7);
  await expect(table.getByRole("columnheader", { name: /W toku/ })).toHaveCount(0);
  await expect(table.getByRole("columnheader", { name: /Data zatwierdzenia/ })).toBeVisible();
  await expect(table.getByRole("link", { name: "TN-03" })).toHaveCount(0);
  await checkState(page, "formula list, marketing");
});
