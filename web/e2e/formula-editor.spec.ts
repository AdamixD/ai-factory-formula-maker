import type { Page } from "@playwright/test";
import { useScenario } from "./scenario";
import { PEOPLE, signedInAs } from "./session";
import { checkState, expect, test } from "./state";
import { formulaId, PERSON_IDS, rawMaterialId, versionId } from "./ids";

// Dialogs are captured alone ({ region }): the page behind them is longer since US-04 and scrolls
// by a varying amount when a dialog opens.
// US-03 (#14) "Skład" of a formula: the composition with its live total (US1), water q.s. (US2),
// phases A–E (US4), read-only compositions and inactive raw materials (US5).

const total = (page: Page) => page.getByRole("status", { name: "Suma składu" });
const composition = (page: Page, version: string) => page.getByRole("table", { name: `Skład receptury ${version}` });
/** The "Skład" section, for states whose subject is below the fold. */
const section = (page: Page) => page.getByRole("region", { name: "Skład", exact: true });

/** Waits for the toasts to leave (5 s) so a capture shows the state, not the notice of the change. */
async function closeToasts(page: Page) {
  await expect(page.locator('[data-slot="toast"]')).toHaveCount(0, { timeout: 15_000 });
}

/**
 * Waits until no section of the formula page is loading, so a click below the fold does not scroll
 * the page while the sections above it grow (#43; specs/038-unstable-limits-e2e research R4).
 */
async function sectionsLoaded(page: Page) {
  await expect(page.getByRole("status", { name: /^(Wczytywanie|Sprawdzanie)/ })).toHaveCount(0, { timeout: 15_000 });
}

async function lineMenu(page: Page, line: string, item: string) {
  await page.getByRole("button", { name: `Akcje: ${line}` }).click();
  await page.getByRole("menuitem", { name: item }).click();
  await expect(page.getByRole("menu")).toHaveCount(0);
}

test("US1: KN-07 v3 as the sheet, a line added, corrected, moved and removed", async ({ page }) => {
  await signedInAs(page, PEOPLE.technologist);
  await page.goto(`/formulas/${formulaId("KN-07")}`);
  await expect(composition(page, "KN-07 v3 A").locator("tbody tr")).toHaveCount(17); // 3 phases, 14 lines
  await expect(total(page)).toContainText("99,980 %");
  await expect(total(page)).toContainText("Brakuje 0,020 %");
  await checkState(page, "KN-07 v3 as the sheet");

  await page.getByRole("button", { name: "Dodaj surowiec do fazy C" }).click();
  const dialog = page.getByRole("dialog", { name: "Dodaj surowiec do fazy C" });
  await page.getByRole("searchbox").fill("panth");
  await dialog.getByLabel("Udział % w/w").fill("0,1234");
  await dialog.getByRole("button", { name: "Dodaj surowiec" }).click();
  await expect(dialog.getByText("Wybierz surowiec z listy")).toHaveCount(2);
  await expect(dialog.getByText(/Najwyżej 3 miejsca po przecinku$/)).toHaveCount(2);
  await checkState(page, "line dialog with errors", { region: dialog.locator("form") });
  await page.mouse.click(5, 5); // outside the dialog: a dialog with changes stays open
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("alertdialog", { name: "Odrzucić wpisane zmiany?" })).toBeVisible();
  await checkState(page, "discard question", { region: page.getByRole("alertdialog") });
  await page.getByRole("alertdialog").getByRole("button", { name: "Anuluj" }).click();
  await expect(page.getByRole("alertdialog")).toHaveCount(0);

  await dialog.getByRole("radio", { name: /S-017 D-Pantenol 75 L/ }).click();
  await dialog.getByLabel("Udział % w/w").fill("0,5");
  await dialog.getByRole("button", { name: "Dodaj surowiec" }).click();
  await expect(dialog).toHaveCount(0);
  await expect(total(page)).toContainText("Nadmiar 0,480 %");

  await page.getByRole("button", { name: "Dodaj surowiec do fazy A" }).click();
  const again = page.getByRole("dialog", { name: "Dodaj surowiec do fazy A" });
  await page.getByRole("searchbox").fill("S-002");
  await again.getByRole("radio", { name: /S-002 Gliceryna/ }).click();
  await again.getByLabel("Udział % w/w").fill("1");
  await again.getByRole("button", { name: "Dodaj surowiec" }).click();
  await expect(again.getByText("Surowiec S-002 jest już w fazie A. Zmień udział w istniejącej linii.")).toHaveCount(2);
  await checkState(page, "raw material already in the phase", { region: again.locator("form") });
  await again.getByRole("button", { name: "Anuluj" }).click();
  await page.getByRole("alertdialog", { name: "Odrzucić wpisane zmiany?" }).getByRole("button", { name: "Odrzuć zmiany" }).click();
  await expect(again).toHaveCount(0);

  await lineMenu(page, "S-017 D-Pantenol 75 L w fazie C", "Usuń");
  await expect(page.getByText("Usunięto S-017 D-Pantenol 75 L z fazy C")).toBeVisible();
  await lineMenu(page, "S-001 Woda demineralizowana w fazie A", "Zmień");
  await page.getByRole("dialog").getByLabel("Udział % w/w").fill("72,25");
  await page.getByRole("dialog").getByRole("button", { name: "Zapisz linię" }).click();
  await expect(total(page)).toContainText("W tolerancji");
  await lineMenu(page, "S-012 Sensiva SC 50 w fazie C", "Przesuń w górę");
  await expect(composition(page, "KN-07 v3 A").locator("tbody tr").filter({ hasText: "S-0" }).nth(10)).toContainText("S-012");
  // the table, not the page: a page capture after a menu step scrolled differently between CI runs (run 48553092050)
  await closeToasts(page);
  await page.mouse.move(0, 0);
  await checkState(page, "total within the tolerance", { region: composition(page, "KN-07 v3 A") });
});

test("US2: water q.s. closes the total and an overflow is an error", async ({ page }) => {
  test.setTimeout(60_000); // the page holds "Skład", its limits and "Partia": each capture settles longer
  await signedInAs(page, PEOPLE.technologist);
  await page.goto(`/formulas/${formulaId("KN-07")}`);
  await lineMenu(page, "S-001 Woda demineralizowana w fazie A", "Zmień");
  await page.getByRole("dialog").getByRole("checkbox", { name: /q\.s\./ }).click();
  await checkState(page, "q.s. ticked in the line dialog", { region: page.getByRole("dialog").locator("form") });
  await page.getByRole("dialog").getByRole("button", { name: "Zapisz linię" }).click();
  await expect(composition(page, "KN-07 v3 A").locator("tr").filter({ hasText: "S-001" })).toContainText("72,250");
  await expect(total(page)).toContainText("100,000 %");
  await closeToasts(page);
  await checkState(page, "water q.s.", { region: section(page) });

  await lineMenu(page, "S-006 MCT Oil w fazie B", "Zmień");
  await page.getByRole("dialog").getByLabel("Udział % w/w").fill("81");
  await page.getByRole("dialog").getByRole("button", { name: "Zapisz linię" }).click();
  await expect(total(page)).toContainText("Pozostałe składniki przekraczają 100 % o 0,750 %");
  await expect(composition(page, "KN-07 v3 A").locator("tr").filter({ hasText: "S-001" })).toContainText("–");
  await closeToasts(page);
  await checkState(page, "q.s. overflow", { region: section(page) });

  await page.getByRole("button", { name: "Dodaj surowiec do fazy C" }).click();
  const dialog = page.getByRole("dialog", { name: "Dodaj surowiec do fazy C" });
  // a search keeps the list unscrolled: clicking an item lower down scrolls it by a varying amount
  await page.getByRole("searchbox").fill("S-002");
  await dialog.getByRole("radio", { name: /S-002 Gliceryna/ }).click();
  await expect(dialog.getByRole("checkbox")).toHaveCount(0);
  await checkState(page, "no q.s. for glycerin", { region: dialog.locator("form") });
  await page.getByRole("searchbox").fill("S-001");
  await dialog.getByRole("radio", { name: /S-001 Woda/ }).click();
  await dialog.getByRole("checkbox", { name: /q\.s\./ }).click();
  await dialog.getByRole("button", { name: "Dodaj surowiec" }).click();
  await expect(dialog.getByText("Tylko jedna linia może być q.s. Najpierw odznacz q.s. w drugiej linii wody.")).toHaveCount(2);
  // The long message wraps within the dialog: no part of the form runs past the card (#15 R7-1, T-03).
  const [form, card] = await Promise.all([dialog.locator("form").boundingBox(), dialog.boundingBox()]);
  expect(form!.x + form!.width).toBeLessThanOrEqual(card!.x + card!.width);
  // The form, like the other dialog states: the dialog's rounded corners show the page behind it,
  // which scrolls by a varying amount (#17 R3-1).
  await checkState(page, "second q.s. refused", { region: dialog.locator("form") });
});

test("US4: phases of TN-03 removed, added back, described and refused", async ({ page }) => {
  await signedInAs(page, PERSON_IDS.kamil);
  await page.goto(`/formulas/${formulaId("TN-03")}`);
  await expect(composition(page, "TN-03 v1 A")).toContainText("Faza nie ma jeszcze surowców.");
  await sectionsLoaded(page);
  await page.getByRole("button", { name: "Akcje: faza B" }).click();
  await page.getByRole("menuitem", { name: "Usuń fazę" }).click();
  await expect(composition(page, "TN-03 v1 A").getByRole("rowheader", { name: /Faza B/ })).toHaveCount(0);
  await expect(page.getByText("Usunięto fazę B")).toBeVisible();
  // the composition table without the toast, not the page: the page's scroll after the menu click
  // differed between CI runs (run 48543781931), and the whole section is taller than the viewport
  await expect(page.locator('[data-slot="toast"]')).toHaveCount(0, { timeout: 15_000 });
  await page.mouse.move(0, 0);
  await checkState(page, "TN-03 without phase B", { region: composition(page, "TN-03 v1 A") });

  await page.getByRole("button", { name: "Dodaj fazę B" }).click();
  const dialog = page.getByRole("dialog", { name: "Opis fazy B" });
  await expect(dialog.getByLabel("Opis")).toBeFocused();
  await checkState(page, "phase description dialog", { region: dialog.locator("form") });
  await dialog.getByLabel("Opis").fill("olejowa");
  await page.mouse.click(5, 5); // outside the dialog: a changed description stays open
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Zapisz opis" }).click();
  await expect(composition(page, "TN-03 v1 A").getByRole("rowheader", { name: "Faza B · olejowa" })).toBeVisible();
  for (const letter of ["D", "E"]) {
    await page.getByRole("button", { name: `Dodaj fazę ${letter}` }).click();
    await page.getByRole("dialog", { name: `Opis fazy ${letter}` }).getByRole("button", { name: "Anuluj" }).click();
    await expect(composition(page, "TN-03 v1 A").getByRole("rowheader", { name: `Faza ${letter} · bez opisu` })).toBeVisible();
  }
  await expect(page.getByRole("button", { name: /Dodaj fazę/ })).toHaveCount(0);
  await closeToasts(page);
  await checkState(page, "five phases A–E", { region: section(page) });

  await page.getByRole("button", { name: "Akcje: faza A" }).click();
  await page.getByRole("menuitem", { name: "Usuń fazę" }).click();
  const refused = page.getByRole("alert").filter({ hasText: "Faza A ma surowce. Usunąć można tylko pustą fazę." });
  await expect(refused).toBeVisible();
  // The section, not the page: "Zatwierdzanie" (US-05) above "Skład" pushed the refusal out of the viewport.
  await checkState(page, "phase with lines refused", { region: section(page) });
});

test("US5: another person's draft is read-only and another version can be chosen", async ({ page }) => {
  await signedInAs(page, PEOPLE.regulatory);
  await page.goto(`/formulas/${formulaId("KN-07")}?version=${versionId("KN-07", "3A")}`);
  await expect(composition(page, "KN-07 v3 A")).toBeVisible();
  await expect(page.getByRole("button", { name: /Akcje:/ })).toHaveCount(0);
  await expect(page.getByText("Wersję roboczą zmienia tylko jej autor (Tomasz Wróbel).")).toBeVisible();
  await checkState(page, "read-only draft");
  await page.getByRole("combobox", { name: "Wersja" }).click();
  await page.getByRole("option", { name: /v2 · Zatwierdzona/ }).click();
  await expect(page).toHaveURL(new RegExp(`version=${versionId("KN-07", "2")}$`));
  await expect(composition(page, "KN-07 v2").locator("tr").filter({ hasText: "S-011" })).toContainText("0,800");
  await page.mouse.move(0, 0);
  await checkState(page, "approved version v2", { region: composition(page, "KN-07 v2") });
});

test("US5: an inactive raw material is marked and its draft warned about", async ({ page }) => {
  await signedInAs(page, PEOPLE.senior);
  await page.goto(`/raw-materials/${rawMaterialId("S-012")}`);
  await page.getByRole("button", { name: "Oznacz jako nieaktywny" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Oznacz jako nieaktywny" }).click();
  await expect(page.getByRole("button", { name: "Aktywuj" })).toBeVisible();
  // the mock keeps the change while the page stays loaded: sign in as the author without a reload
  await page.getByRole("button", { name: /Anna Kowal/ }).click();
  await page.getByRole("menuitem", { name: /Tomasz Wróbel/ }).click();
  await expect(page.getByRole("button", { name: /Tomasz Wróbel/ })).toBeVisible();
  await page.getByRole("link", { name: "Receptury" }).first().click();
  await page.getByRole("link", { name: "KN-07" }).click();
  await expect(page.getByText("Skład zawiera surowiec nieaktywny")).toBeVisible();
  await expect(composition(page, "KN-07 v3 A").locator("tr").filter({ hasText: "S-012" })).toContainText("Nieaktywny");
  await closeToasts(page);
  await checkState(page, "inactive raw material warning", { region: section(page) });
  await sectionsLoaded(page);
  await lineMenu(page, "S-012 Sensiva SC 50 w fazie C", "Usuń");
  await expect(page.getByText("Skład zawiera surowiec nieaktywny")).toHaveCount(0);
  // the table, not the page: the page's scroll after the menu step differed between CI runs (run 48553092050)
  await closeToasts(page);
  await page.mouse.move(0, 0);
  await checkState(page, "warning gone after the line is removed", { region: composition(page, "KN-07 v3 A") });
});

test("the composition while loading", async ({ page }) => {
  await useScenario(page, { composition: "loading" });
  await signedInAs(page, PEOPLE.technologist);
  await page.goto(`/formulas/${formulaId("KN-07")}`);
  await expect(page.getByRole("status", { name: "Wczytywanie składu" })).toBeAttached();
  await checkState(page, "composition loading");
});

test("the composition when loading fails", async ({ page }) => {
  await useScenario(page, { composition: "error" });
  await signedInAs(page, PEOPLE.technologist);
  await page.goto(`/formulas/${formulaId("KN-07")}`);
  await expect(section(page).getByText("Nie udało się wczytać składu.")).toBeVisible();
  await expect(section(page).getByRole("button", { name: "Spróbuj ponownie" })).toBeVisible();
  await checkState(page, "composition failed");
});

test("the raw material list of the line dialog while loading", async ({ page }) => {
  await useScenario(page, { rawMaterials: "loading" });
  await signedInAs(page, PEOPLE.technologist);
  await page.goto(`/formulas/${formulaId("KN-07")}`);
  // the composition first: a click while it still renders scrolls the page behind the dialog by a varying amount
  await expect(composition(page, "KN-07 v3 A").locator("tbody tr")).toHaveCount(17);
  await page.getByRole("button", { name: "Dodaj surowiec do fazy C" }).click();
  await expect(page.getByRole("dialog").getByRole("status", { name: "Wczytywanie surowców" })).toBeAttached();
  // the dialog's form alone: its state is the subject, and the dialog's rounded corners would show the page behind
  await checkState(page, "raw material list loading", { region: page.getByRole("dialog").locator("form") });
});

test("the raw material list of the line dialog when it fails", async ({ page }) => {
  await useScenario(page, { rawMaterials: "error" });
  await signedInAs(page, PEOPLE.technologist);
  await page.goto(`/formulas/${formulaId("KN-07")}`);
  // the composition first: a click while it still renders scrolls the page behind the dialog by a varying amount
  await expect(composition(page, "KN-07 v3 A").locator("tbody tr")).toHaveCount(17);
  await page.getByRole("button", { name: "Dodaj surowiec do fazy C" }).click();
  await expect(page.getByRole("dialog").getByText("Nie udało się wczytać katalogu surowców.")).toBeVisible();
  await expect(page.getByRole("dialog").getByText("Lista surowców jest niedostępna.")).toBeVisible();
  // the dialog's form alone: its state is the subject, and the dialog's rounded corners would show the page behind
  await checkState(page, "raw material list failed", { region: page.getByRole("dialog").locator("form") });
});

test("leaving the page with changes in a dialog asks first (UX-FORM-10)", async ({ page }) => {
  await signedInAs(page, PEOPLE.technologist);
  await page.goto("/formulas");
  await page.getByRole("link", { name: "KN-07" }).click();
  await page.getByRole("button", { name: "Dodaj surowiec do fazy C" }).click();
  const dialog = page.getByRole("dialog", { name: "Dodaj surowiec do fazy C" });
  await dialog.getByLabel("Udział % w/w").fill("1");

  // the browser's Back inside the application waits for the answer
  await page.goBack();
  const question = page.getByRole("alertdialog", { name: "Wyjść bez zapisywania?" });
  await expect(question).toBeVisible();
  await question.getByRole("button", { name: "Anuluj" }).click();
  await expect(page).toHaveURL(`/formulas/${formulaId("KN-07")}`);
  await expect(dialog.getByLabel("Udział % w/w")).toHaveValue("1");

  // confirming the question carries on with the navigation
  await page.goBack();
  await question.getByRole("button", { name: "Wyjdź bez zapisywania" }).click();
  await expect(page).toHaveURL(/\/formulas$/);
  await expect(page.getByRole("table", { name: "Receptury" })).toBeVisible();

  // closing the tab with changes in a dialog gets the browser's own question
  await page.getByRole("link", { name: "KN-07" }).click();
  await page.getByRole("button", { name: "Dodaj surowiec do fazy C" }).click();
  await dialog.getByLabel("Udział % w/w").fill("1");
  const asked = page.waitForEvent("dialog");
  await page.close({ runBeforeUnload: true });
  const prompt = await asked;
  expect(prompt.type()).toBe("beforeunload");
  await prompt.accept();
});
