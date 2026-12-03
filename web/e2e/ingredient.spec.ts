import { PEOPLE, signedInAs } from "./session";
import { checkState, expect, test } from "./state";

// US-02 US4 (FR-28, BR-21, BR-23): regulatory keeps the ingredients and their limits.
test.beforeEach(async ({ page }) => {
  await signedInAs(page, PEOPLE.regulatory);
});

const limits = (page: import("@playwright/test").Page, inci: string) => page.getByRole("table", { name: `Limity składnika ${inci}` }).locator("tbody tr");

test("set a missing limit: errors, then saved", async ({ page }) => {
  await page.goto("/ingredients/ethylhexylglycerin");
  await expect(limits(page, "Ethylhexylglycerin")).toHaveCount(4);
  await checkState(page, "ingredient for regulatory");
  await page.getByRole("link", { name: "Edytuj limit wewnętrzny Leave-on" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Ethylhexylglycerin: limit wewnętrzny Leave-on" })).toBeVisible();
  await page.getByLabel("Maksymalne stężenie (% w/w)").fill("0,0005");
  await page.getByRole("button", { name: "Zapisz limit" }).click();
  await expect(page.getByText("Podaj źródło limitu, np. CosIng – zał. V").first()).toBeVisible();
  await checkState(page, "limit form with errors");
  await page.getByLabel("Maksymalne stężenie (% w/w)").fill("0,3");
  await page.getByLabel("Źródło").fill("PR-RD-04 pkt 5.1");
  await page.getByRole("button", { name: "Zapisz limit" }).click();
  await expect(limits(page, "Ethylhexylglycerin").nth(1)).toContainText("0,300 %");
  await checkState(page, "limit saved");
});

test("lower a limit after a confirmation", async ({ page }) => {
  await page.goto("/ingredients/phenoxyethanol/limits/internal/leave-on");
  await page.getByLabel("Maksymalne stężenie (% w/w)").fill("0,7");
  await page.getByRole("button", { name: "Zapisz limit" }).click();
  await expect(page.getByRole("alertdialog")).toContainText("z 0,800 % na 0,700 %");
  await checkState(page, "lower limit dialog");
  await page.getByRole("button", { name: "Obniż limit" }).click();
  await expect(limits(page, "Phenoxyethanol").nth(1)).toContainText("0,700 %");
});

test("a text condition and confirming a limit as current", async ({ page }) => {
  await page.goto("/ingredients/aqua/limits/legal/rinse-off");
  await page.getByRole("radio", { name: /Warunek opisowy/ }).check();
  await expect(page.getByLabel("Warunek", { exact: true })).toBeVisible();
  await checkState(page, "text condition form");
  await page.goto("/ingredients/aqua");
  await page.getByRole("button", { name: "Potwierdź aktualność: limit prawny Leave-on" }).click();
  await expect(page.getByText("niezweryfikowany")).toHaveCount(1);
});

test("add, rename and delete an ingredient; a used one is locked", async ({ page }) => {
  await page.goto("/ingredients");
  await page.getByRole("link", { name: "Dodaj składnik" }).click();
  await page.getByLabel("Nazwa INCI").fill("glycerin");
  await page.getByRole("button", { name: "Dodaj składnik" }).click();
  await expect(page.getByText("Ten składnik jest już w słowniku").first()).toBeVisible();
  await checkState(page, "name taken");
  await page.getByLabel("Nazwa INCI").fill("Bisabolol");
  await page.getByRole("button", { name: "Dodaj składnik" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Bisabolol" })).toBeVisible();
  await page.getByRole("link", { name: "Zmień nazwę" }).click();
  await page.getByLabel("Nazwa INCI").fill("alpha-Bisabolol");
  await page.getByRole("button", { name: "Zapisz nazwę" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "alpha-Bisabolol" })).toBeVisible();
  await page.getByRole("button", { name: "Usuń" }).click();
  await checkState(page, "delete ingredient dialog");
  await page.getByRole("button", { name: "Usuń składnik" }).click();
  await expect(page).toHaveURL(/\/ingredients$/);

  await page.goto("/ingredients/glycerin");
  await expect(page.getByRole("button", { name: "Usuń" })).toBeDisabled();
  await expect(page.getByText(/jest w składzie 2 surowców/)).toBeVisible();
  await checkState(page, "used ingredient");
});
