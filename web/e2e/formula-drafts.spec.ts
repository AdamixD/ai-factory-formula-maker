import type { Page } from "@playwright/test";
import { PEOPLE, signedInAs } from "./session";
import { checkState, expect, test } from "./state";
import { formulaId, PERSON_IDS, versionId } from "./ids";

// US-09 (#34) taking over, discarding and copying a draft (FR-22, FR-23, FR-24): KN-07 has v2 in
// force, v3 A (draft, Tomasz Wróbel) and v3 B (submitted, Kamil Duda); TN-03 has only the draft
// v1 A (Kamil Duda). Every state captures its section or table ({ region }); a dialog is captured
// as a fragment – the question and the buttons of a confirmation, the form of the copy – because its translucent
// edge shows the page behind and differed between CI runs (run 47371801298). The pointer leaves
// controls and the toasts leave before a capture. The sample data lives until a reload, so a
// test moves between pages by links after its first navigation.

const KAMIL = PERSON_IDS.kamil;

const versions = (page: Page) => page.getByRole("region", { name: "Wersje", exact: true });
const approval = (page: Page) => page.getByRole("region", { name: "Zatwierdzanie", exact: true });
const history = (page: Page) => page.getByRole("region", { name: "Historia", exact: true });
/** The question and description of a confirmation, and its buttons, without its edge (see above). */
const question = (dialog: ReturnType<Page["getByRole"]>) => dialog.locator('[data-slot="alert-dialog-header"]');
const actions = (dialog: ReturnType<Page["getByRole"]>) => dialog.locator('[data-slot="alert-dialog-footer"]');
const noToasts = (page: Page) => expect(page.locator('[data-slot="toast"]')).toHaveCount(0, { timeout: 15_000 });

test("US1: Kamil Duda takes over Tomasz Wróbel's v3 A", async ({ page }) => {
  test.setTimeout(120_000);
  await signedInAs(page, KAMIL);
  await page.goto(`/formulas/${formulaId("KN-07")}?version=${versionId("KN-07", "3A")}`);
  await expect(approval(page)).toContainText("v3 A · autor: Tomasz Wróbel", { timeout: 15_000 });
  await expect(approval(page).getByRole("button", { name: "Przejmij wariant" })).toBeVisible();
  await checkState(page, "someone else's draft offered for a take over", { region: approval(page) });

  await approval(page).getByRole("button", { name: "Przejmij wariant" }).click();
  const confirm = page.getByRole("alertdialog", { name: "Przejąć wariant v3 A?" });
  await expect(confirm).toContainText("Dotychczasowy autor (Tomasz Wróbel)");
  await page.mouse.move(0, 0);
  await checkState(page, "take over dialog", { region: question(confirm) });

  await confirm.getByRole("button", { name: "Przejmij wariant" }).click();
  await expect(confirm).toHaveCount(0);
  await expect(approval(page)).toContainText("v3 A · autor: Kamil Duda");
  await expect(approval(page).getByRole("button", { name: "Odrzuć wariant" })).toBeVisible();
  await noToasts(page);
  await page.mouse.move(0, 0);
  await checkState(page, "approval after a take over", { region: approval(page) });
  await checkState(page, "history after a take over", { region: history(page) });
});

test("US2: Tomasz Wróbel discards v3 C; its row stays in Wersje", async ({ page }) => {
  test.setTimeout(180_000);
  await signedInAs(page, PEOPLE.technologist);
  await page.goto(`/formulas/${formulaId("KN-07")}`);
  await expect(page.getByRole("table", { name: "Skład receptury KN-07 v3 A" })).toBeVisible({ timeout: 15_000 });
  await versions(page).getByRole("button", { name: "Nowy wariant" }).click();
  await page.getByRole("dialog", { name: "Utworzyć wariant v3 C?" }).getByRole("button", { name: "Utwórz wariant" }).click();
  await expect(page.getByRole("table", { name: "Skład receptury KN-07 v3 C" })).toBeVisible();
  await noToasts(page);

  await approval(page).getByRole("button", { name: "Odrzuć wariant" }).click();
  const confirm = page.getByRole("alertdialog", { name: "Odrzucić v3 C?" });
  await expect(confirm).toContainText("Tej operacji nie można cofnąć.");
  await page.mouse.move(0, 0);
  await checkState(page, "discard variant dialog", { region: question(confirm) });
  await checkState(page, "discard variant dialog actions", { region: actions(confirm) });
  await confirm.getByRole("button", { name: "Odrzuć wariant" }).click();
  await expect(confirm).toHaveCount(0);
  await expect(page.getByRole("table", { name: "Skład receptury KN-07 v3 A" })).toBeVisible();
  await expect(versions(page)).toContainText("odrzucenie: Tomasz Wróbel, 15 gru 2026");
  await noToasts(page);
  await page.mouse.move(0, 0);
  await checkState(page, "versions with a discarded variant", { region: versions(page) });
});

test("US2: Kamil Duda discards TN-03 with its only version; its number stays reserved", async ({ page }) => {
  test.setTimeout(180_000);
  await signedInAs(page, KAMIL);
  await page.goto(`/formulas/${formulaId("TN-03")}`);
  await approval(page).getByRole("button", { name: "Odrzuć wariant" }).click({ timeout: 15_000 });
  const confirm = page.getByRole("alertdialog", { name: "Odrzucić v1 A?" });
  await expect(confirm).toContainText("Receptura TN-03 zniknie z listy");
  await page.mouse.move(0, 0);
  await checkState(page, "discard formula dialog", { region: question(confirm) });
  await confirm.getByRole("button", { name: "Odrzuć wariant" }).click();
  await expect(page.getByRole("table", { name: "Receptury" })).toBeVisible();
  await expect(page.getByRole("table", { name: "Receptury" })).not.toContainText("TN-03");
  await noToasts(page);

  await page.getByRole("link", { name: "Nowa receptura" }).first().click();
  await page.getByLabel("Numer receptury").fill("TN-03");
  await page.getByLabel("Nazwa").fill("Tonik");
  await page.getByRole("radio", { name: /rinse-off/ }).click();
  await page.getByRole("button", { name: "Utwórz recepturę" }).click();
  await expect(page.getByText("Numer TN-03 jest już zajęty – numeru odrzuconej receptury też nie można użyć ponownie. Podaj inny numer.").first()).toBeVisible();
  await page.mouse.move(0, 0);
  await checkState(page, "reserved number refused", { region: page.locator("form") });
});

test("US3: Tomasz Wróbel copies KN-07 v3 B into KN-20", async ({ page }) => {
  test.setTimeout(180_000);
  await signedInAs(page, PEOPLE.technologist);
  await page.goto(`/formulas/${formulaId("KN-07")}?version=${versionId("KN-07", "3B")}`);
  await expect(page.getByRole("table", { name: "Skład receptury KN-07 v3 B" })).toBeVisible({ timeout: 15_000 });

  await versions(page).getByRole("button", { name: "Kopiuj recepturę" }).click();
  const copy = page.getByRole("dialog", { name: "Kopiuj recepturę" });
  await expect(copy).toContainText("Kopia: KN-07 v3 B");
  await expect(copy.getByLabel("Nazwa")).toHaveValue("Kopia – Krem nawilżający 50 ml");
  await page.mouse.move(0, 0);
  // The form, inside the dialog's padding: the dialog's translucent edge showed the page behind.
  await checkState(page, "copy dialog", { region: copy.locator("form") });

  await copy.getByLabel("Numer nowej receptury").fill("SR-11");
  await copy.getByRole("button", { name: "Kopiuj recepturę" }).click();
  await expect(copy.getByText("Numer SR-11 jest już zajęty – numeru odrzuconej receptury też nie można użyć ponownie. Podaj inny numer.").first()).toBeVisible();
  await page.mouse.move(0, 0);
  await checkState(page, "copy refused for a number in use", { region: copy.locator("form") });

  await copy.getByLabel("Numer nowej receptury").fill("KN-20");
  await copy.getByLabel("Nazwa").fill("Krem nawilżający – próba");
  await copy.getByRole("button", { name: "Kopiuj recepturę" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "KN-20 Krem nawilżający – próba" })).toBeVisible();
  await expect(page.getByRole("table", { name: "Skład receptury KN-20 v1 A" })).toBeVisible();
  await noToasts(page);
  await checkState(page, "history of a copied formula", { region: history(page) });
});
