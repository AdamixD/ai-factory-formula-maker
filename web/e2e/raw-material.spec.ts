import { PEOPLE, signedInAs } from "./session";
import { checkState, expect, test } from "./state";

// US-02 US2 (FR-02, FR-04, BR-14, BR-22): a senior technologist maintains the raw materials.
test.beforeEach(async ({ page }) => {
  await signedInAs(page, PEOPLE.senior);
});

test("add a raw material: errors, then the next code", async ({ page }) => {
  await page.goto("/raw-materials");
  await page.getByRole("link", { name: "Dodaj surowiec" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Dodaj surowiec" })).toBeVisible();
  await page.getByLabel("Cena PLN/kg").fill("1,234");
  await page.getByRole("button", { name: "Dodaj surowiec" }).click();
  await expect(page.getByText("Podaj nazwę handlową").first()).toBeVisible();
  await checkState(page, "form with errors");

  await page.getByLabel("Nazwa handlowa").fill("Alantoina Pharma");
  await page.getByLabel("Funkcja").fill("składnik łagodzący");
  await page.getByLabel("Dostawca").fill("BioActiva");
  await page.getByLabel("Cena PLN/kg").fill("64,50");
  await page.getByRole("combobox", { name: "Składnik INCI" }).click();
  await page.getByRole("option", { name: "Allantoin" }).click();
  await page.getByRole("button", { name: "Dodaj surowiec" }).click();
  await expect(page).toHaveURL(/\/raw-materials\/S-018$/);
  await expect(page.getByRole("heading", { level: 1, name: "S-018 Alantoina Pharma" })).toBeVisible();
  await checkState(page, "created");

  await page.getByRole("button", { name: "Usuń" }).click();
  await expect(page.getByRole("alertdialog")).toContainText("Usunąć surowiec S-018?");
  await checkState(page, "delete dialog");
  await page.getByRole("button", { name: "Usuń surowiec" }).click();
  await expect(page).toHaveURL(/\/raw-materials$/);
  await expect(page.getByRole("link", { name: "S-018" })).toHaveCount(0);
});

test("a used raw material: its ingredient locked, deletion refused, made inactive", async ({ page }) => {
  await page.goto("/raw-materials/S-011");
  await expect(page.getByRole("button", { name: "Usuń" })).toBeDisabled();
  await expect(page.getByText(/Surowca nie można usunąć, bo jest użyty w 8 recepturach/)).toBeVisible();
  await checkState(page, "used raw material");

  await page.getByRole("link", { name: "Edytuj" }).click();
  await expect(page.getByRole("combobox", { name: "Składnik INCI" })).toBeDisabled();
  await page.getByLabel("Cena PLN/kg").fill("32,40");
  await checkState(page, "edit form");
  await page.getByRole("button", { name: "Zapisz zmiany" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "S-011 PHENOXETOL-P" })).toBeVisible();
  await expect(page.getByText("32,40 zł / kg")).toBeVisible();

  await page.getByRole("button", { name: "Oznacz jako nieaktywny" }).click();
  await expect(page.getByRole("alertdialog")).toContainText("w 8 recepturach");
  await checkState(page, "inactivate dialog");
  await page.getByRole("alertdialog").getByRole("button", { name: "Oznacz jako nieaktywny" }).click();
  await expect(page.getByRole("button", { name: "Aktywuj" })).toBeVisible();

  await page.getByRole("link", { name: "Surowce" }).first().click();
  await expect(page.getByRole("link", { name: "S-011" })).toHaveCount(0);
  await page.locator('[aria-haspopup="menu"]').filter({ hasText: "Stan" }).click();
  await page.getByRole("menuitemcheckbox", { name: /Nieaktywny/ }).click();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("table", { name: "Surowce" }).locator("tbody tr")).toHaveCount(1);
  await checkState(page, "inactive raw materials");
});
