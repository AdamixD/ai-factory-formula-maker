import type { Page } from "@playwright/test";
import { PEOPLE, signedInAs } from "./session";
import { checkState, expect, test } from "./state";
import { formulaId, versionId } from "./ids";

// US-08 (#37) the formula sheet and the marketing view (FR-19, FR-31; BR-19, BR-20): KN-07 has
// v2 in force (Anna Kowal, 10 Jul 2026), v1 superseded and the variants v3 A and v3 B at work;
// KR-15 v1 was approved with an accepted deviation. On screen the sheet page sits in the shell;
// the print holds only a copy of the sheet outside the application (research R1). Every state
// captures the sheet, the page's settings, the section or the empty state ({ region }).
// The pointer leaves controls and the toasts leave before a capture.

const sheet = (page: Page, name = "KN-07 Krem nawilżający 50 ml") => page.getByRole("article", { name });
const settings = (page: Page) => page.locator("#sheet-settings");
const empty = (page: Page) => page.locator('main [data-slot="empty"]');
const batch = (page: Page) => page.getByRole("region", { name: "Partia", exact: true });
const inci = (page: Page) => page.getByRole("region", { name: "Skład INCI", exact: true });
const noToasts = (page: Page) => expect(page.locator('[data-slot="toast"]')).toHaveCount(0, { timeout: 15_000 });

test("US1: Anna Kowal opens and prints the sheet of KN-07 v2 at 250 kg", async ({ page }) => {
  test.setTimeout(120_000);
  await signedInAs(page, PEOPLE.senior);
  await page.goto(`/formulas/${formulaId("KN-07")}?version=${versionId("KN-07", "2")}&batch=250kg`);
  await expect(batch(page).getByRole("link", { name: "Karta receptury" })).toBeVisible({ timeout: 15_000 });
  await checkState(page, "Partia of an approved version with the sheet", { region: batch(page) });

  await batch(page).getByRole("link", { name: "Karta receptury" }).click();
  await expect(page).toHaveURL(`/formulas/${formulaId("KN-07")}/sheet?version=${versionId("KN-07", "2")}&batch=250kg`);
  await expect(sheet(page)).toContainText("Zatwierdzenie: Anna Kowal, 10 lip 2026");
  await expect(sheet(page).getByRole("row").filter({ hasText: "Aqua" })).toContainText("180,875 kg");
  await checkState(page, "sheet of KN-07 v2 at 250 kg", { region: sheet(page) });
  await checkState(page, "sheet settings with the print and the note", { region: settings(page) });

  // The print holds only the sheet: the application is hidden, its copy outside is shown (spec FR-008).
  await page.emulateMedia({ media: "print" });
  await expect(page.locator("#root")).toBeHidden();
  await expect(page.locator("body > article")).toBeVisible();
  await expect(page.locator("body > article")).toContainText("Zatwierdzenie: Anna Kowal, 10 lip 2026");
  await expect(page.locator("body > article")).not.toContainText("Podgląd");
  await page.emulateMedia({ media: "screen" });
  await expect(page.locator("body > article")).toBeHidden();

  const field = page.getByLabel("Wielkość partii", { exact: true });
  await field.fill("1,5");
  await expect(sheet(page).getByRole("row").filter({ hasText: "Aqua" })).toContainText("1085,3 g");
  await expect(page).toHaveURL(/batch=1\.5kg/);
  await field.fill("0");
  await expect(settings(page).getByText("Partia musi mieć co najmniej 1 g")).toBeVisible();
  await expect(sheet(page).getByRole("row").filter({ hasText: "Aqua" })).toContainText("1085,3 g");
  await field.blur(); // no caret or focus ring in the capture
  await checkState(page, "sheet settings with an invalid batch size", { region: settings(page) });
});

test("US1: the sheet of KR-15 v1 lists its accepted deviation", async ({ page }) => {
  await signedInAs(page, PEOPLE.regulatory);
  await page.goto(`/formulas/${formulaId("KR-15")}/sheet`);
  const kr15 = sheet(page, "KR-15 Krem na noc");
  await expect(kr15).toContainText("Zaakceptowane odstępstwo: Phenoxyethanol 0,950 % (dr Piotr Nowicki, 18 wrz 2026)", { timeout: 15_000 });
  await checkState(page, "sheet of KR-15 v1 with its deviation", { region: kr15 });
});

test("US2: a superseded version says so, a variant at work has no sheet", async ({ page }) => {
  test.setTimeout(90_000);
  await signedInAs(page, PEOPLE.senior);
  await page.goto(`/formulas/${formulaId("KN-07")}/sheet?version=${versionId("KN-07", "1")}`);
  await expect(sheet(page)).toContainText("Wersja nieobowiązująca – zastąpiona przez v2 10 lip 2026", { timeout: 15_000 });
  await checkState(page, "sheet of the superseded KN-07 v1", { region: sheet(page).locator("header") });

  await page.goto(`/formulas/${formulaId("KN-07")}/sheet?version=${versionId("KN-07", "3A")}`);
  await expect(empty(page)).toContainText("Kartę receptury można przygotować tylko dla zatwierdzonej wersji", { timeout: 15_000 });
  await checkState(page, "sheet refused for a draft", { region: empty(page) });

  await page.goto("/formulas/00000002-0000-4000-8000-999999999999/sheet");
  await expect(empty(page)).toContainText("Nie znaleziono strony", { timeout: 15_000 });
  await checkState(page, "sheet of an unknown formula", { region: empty(page) });

  await page.goto(`/formulas/${formulaId("KN-07")}?version=${versionId("KN-07", "3A")}`);
  await expect(batch(page)).toContainText("Kartę receptury można przygotować tylko dla zatwierdzonej wersji.", { timeout: 15_000 });
  await expect(batch(page).getByRole("link", { name: "Karta receptury" })).toHaveCount(0);
});

test("US3: Julia Bąk copies the INCI list of KN-07", async ({ page, context }) => {
  test.setTimeout(90_000);
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await signedInAs(page, PEOPLE.marketing);
  await page.goto(`/formulas/${formulaId("KN-07")}`);
  await expect(inci(page)).toContainText("Aqua, Caprylic/Capric Triglyceride, Glycerin, Niacinamide", { timeout: 15_000 });
  await expect(inci(page)).not.toContainText("%");
  await checkState(page, "INCI list of KN-07 v2 for marketing", { region: inci(page) });

  await inci(page).getByRole("button", { name: "Kopiuj" }).click();
  await expect(page.getByText("Skopiowano skład INCI")).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/^Aqua, Caprylic\/Capric Triglyceride, .*, Citric Acid$/);
  await noToasts(page);

  // A failed copy stays as a message under the line (AC US3/3).
  await page.evaluate(() => {
    navigator.clipboard.writeText = () => Promise.reject(new Error("denied"));
  });
  await inci(page).getByRole("button", { name: "Kopiuj" }).click();
  await expect(inci(page).getByRole("alert")).toContainText("Nie udało się skopiować składu INCI. Zaznacz tekst i skopiuj go ręcznie.");
  await checkState(page, "INCI list after a failed copy", { region: inci(page) });

  await page.goto(`/formulas/${formulaId("KN-07")}?version=${versionId("KN-07", "1")}`);
  await expect(inci(page)).toContainText("Wersja nieobowiązująca", { timeout: 15_000 });
  await checkState(page, "INCI list of the superseded KN-07 v1 for marketing", { region: inci(page) });

  await page.goto(`/formulas/${formulaId("KN-07")}/sheet`);
  await expect(page.getByRole("heading", { level: 1, name: "Brak dostępu" })).toBeVisible({ timeout: 15_000 });
  await checkState(page, "sheet not for marketing", { region: empty(page) });
});
