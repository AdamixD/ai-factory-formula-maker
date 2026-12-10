import { useScenario } from "./scenario";
import { PEOPLE, signedInAs } from "./session";
import { checkState, expect, test } from "./state";
import { rawMaterialId } from "./ids";

// US-02 US1 (FR-02, FR-04, FR-20): browse the raw material catalogue.
const codes = (page: import("@playwright/test").Page) => page.getByRole("table", { name: "Surowce" }).locator("tbody tr td:first-child");

test.beforeEach(async ({ page }) => {
  await signedInAs(page, PEOPLE.technologist);
});

test("the active raw materials, searched by name or INCI", async ({ page }) => {
  await page.goto("/raw-materials");
  await expect(codes(page)).toHaveCount(17);
  await expect(page.getByRole("link", { name: "Dodaj surowiec" })).toHaveCount(0);
  await checkState(page, "raw material list");
  await page.getByPlaceholder("Szukaj po kodzie, nazwie lub INCI").fill("glycerin");
  await expect(codes(page)).toHaveText(["S-002", "S-003", "S-012"]);
  await checkState(page, "search by INCI");
});

test("the supplier filter, kept in the address", async ({ page }) => {
  await page.goto("/raw-materials");
  await expect(codes(page)).toHaveCount(17);
  await page.locator('[aria-haspopup="menu"]').filter({ hasText: "Dostawca" }).click();
  await page.getByRole("menuitemcheckbox", { name: /AromaLab/ }).click();
  await page.keyboard.press("Escape");
  await expect(codes(page)).toHaveText(["S-014"]);
  await checkState(page, "one supplier");
  await page.reload();
  await expect(codes(page)).toHaveText(["S-014"]);
});

test("no raw material matches", async ({ page }) => {
  await page.goto("/raw-materials?q=XYZ");
  await expect(page.getByText("Brak wyników")).toBeVisible();
  await checkState(page, "no results");
});

test("the details of a raw material with the formulas that use it", async ({ page }) => {
  await page.goto("/raw-materials");
  await page.getByRole("link", { name: "S-003" }).click();
  await expect(page).toHaveURL(`/raw-materials/${rawMaterialId("S-003")}`);
  await expect(page.getByRole("heading", { level: 1, name: "S-003 Glycerine Pharma" })).toBeVisible();
  await expect(page.getByRole("table", { name: "Skład surowca S-003" })).toContainText("Glycerin");
  await expect(page.getByRole("table", { name: "Receptury z surowcem S-003" })).toContainText("BL-05");
  await expect(page.getByRole("button", { name: "Usuń" })).toHaveCount(0);
  await checkState(page, "S-003 details");
});

test("the list while loading", async ({ page }) => {
  await useScenario(page, { rawMaterials: "loading" });
  await page.goto("/raw-materials");
  await expect(page.getByRole("table", { name: "Surowce" })).toHaveAttribute("aria-busy", "true");
  await checkState(page, "list loading");
});

test("the list when loading fails", async ({ page }) => {
  await useScenario(page, { rawMaterials: "error" });
  await page.goto("/raw-materials");
  await expect(page.getByRole("button", { name: "Spróbuj ponownie" })).toBeVisible();
  await checkState(page, "list error");
});

test("the details when loading fails", async ({ page }) => {
  await useScenario(page, { rawMaterial: "error" });
  await page.goto(`/raw-materials/${rawMaterialId("S-011")}`);
  await expect(page.getByText("Nie udało się wczytać surowca.")).toBeVisible();
  await checkState(page, "details error");
});
