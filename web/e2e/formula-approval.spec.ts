import type { Page } from "@playwright/test";
import { PEOPLE, signedInAs } from "./session";
import { checkState, expect, test } from "./state";
import { formulaId, PERSON_IDS, versionId } from "./ids";

// US-05 (#20) the approval of a version on a formula's page: submit and withdraw (US1), approve or
// return (US2) and deviations from an internal limit (US3). The person changes through the account
// menu, which keeps the mock's data. Every state captures its section, table or dialog ({ region }).

const approval = (page: Page) => page.getByRole("region", { name: "Zatwierdzanie", exact: true });
const limits = (page: Page) => page.getByRole("table", { name: "Limity składników" });
const history = (page: Page) => page.getByRole("table", { name: /^Historia wersji v/ });
const limitRow = (page: Page, inci: string) => limits(page).getByRole("row").filter({ hasText: inci });
const noToasts = (page: Page) => expect(page.locator('[data-slot="toast"]')).toHaveCount(0, { timeout: 15_000 });

/** Changes one line of "Skład" through its dialog: q.s. for water, or a new share. */
async function changeLine(page: Page, line: string, phase: string, change: { qs: true } | { share: string }) {
  await page.getByRole("button", { name: `Akcje: ${line} w fazie ${phase}` }).click();
  await page.getByRole("menuitem", { name: "Zmień" }).click();
  const dialog = page.getByRole("dialog", { name: `Zmień ${line}` });
  if ("qs" in change) await dialog.getByRole("checkbox", { name: /q\.s\./ }).click();
  else await dialog.getByLabel("Udział % w/w").fill(change.share);
  await dialog.getByRole("button", { name: "Zapisz linię" }).click();
  await expect(dialog).toHaveCount(0);
}

async function switchTo(page: Page, from: string, to: string) {
  await page.getByRole("button", { name: new RegExp(from) }).click();
  await page.getByRole("menuitem", { name: to }).click();
  await expect(page.getByRole("button", { name: new RegExp(to.split(" – ")[0]!) })).toBeVisible();
}

test("US1 and US3: KN-07 v3 refused at 99,980 %, a deviation requested and accepted", async ({ page }) => {
  test.setTimeout(180_000); // six states and a change of person; the pinned container runs it under emulation
  await signedInAs(page, PEOPLE.technologist);
  await page.goto(`/formulas/${formulaId("KN-07")}?version=${versionId("KN-07", "3A")}`);
  // The first load of a formula page can take longer in the pinned container (emulation).
  await expect(approval(page)).toContainText("Suma składu to 99,980 %; przesłać można tylko 100,00 % ±0,01 %.", { timeout: 15_000 });
  await checkState(page, "KN-07 v3 draft with what blocks approval", { region: approval(page) });

  await approval(page).getByRole("button", { name: "Prześlij do zatwierdzenia" }).click();
  await expect(approval(page).getByRole("alert")).toContainText("Suma składu to 99,980 %");
  await checkState(page, "submission refused", { region: approval(page) });

  await limits(page).getByRole("button", { name: "Poproś o odstępstwo: Phenoxyethanol" }).click();
  const request = page.getByRole("dialog", { name: "Odstępstwo: Phenoxyethanol", exact: true });
  await request.getByLabel("Uzasadnienie").fill("Konserwacja przy pH 6,0 wymaga 0,90 %; to poniżej limitu prawnego 1,0 %.");
  await checkState(page, "deviation request dialog", { region: request });
  await request.getByRole("button", { name: "Poproś o odstępstwo" }).click();
  await expect(request).toHaveCount(0);
  await expect(limitRow(page, "Phenoxyethanol")).toContainText("Odstępstwo do decyzji");
  await expect(page.locator('[data-slot="toast"]')).toHaveCount(0, { timeout: 15_000 });
  await checkState(page, "deviation pending in the limit table", { region: limits(page) });

  await switchTo(page, "Tomasz Wróbel", "dr Piotr Nowicki – Kierownik R&D");
  await expect(approval(page).getByRole("button", { name: "Przyjmij" })).toBeVisible();
  await expect(page.locator('[data-slot="toast"]')).toHaveCount(0, { timeout: 15_000 });
  await checkState(page, "deviation waiting for the head of R&D", { region: approval(page) });

  await approval(page).getByRole("button", { name: "Przyjmij" }).click();
  await page.getByRole("alertdialog", { name: "Przyjąć odstępstwo: Phenoxyethanol?" }).getByRole("button", { name: "Przyjmij odstępstwo" }).click();
  await expect(limitRow(page, "Phenoxyethanol")).toContainText("Odstępstwo przyjęte");
  await expect(approval(page)).not.toContainText("wymaga przyjętego odstępstwa");
  await expect(page.locator('[data-slot="toast"]')).toHaveCount(0, { timeout: 15_000 });
  await checkState(page, "deviation accepted in the limit table", { region: limits(page) });
});

test("US2: ŻM-04 v2 approved with its warnings acknowledged", async ({ page }) => {
  test.setTimeout(60_000);
  await signedInAs(page, PEOPLE.senior);
  await page.goto(`/formulas/${formulaId("ŻM-04")}`);
  await expect(approval(page).getByRole("button", { name: "Zatwierdź" })).toBeVisible({ timeout: 15_000 });
  await checkState(page, "ŻM-04 v2 submitted for a reviewer", { region: approval(page) });

  await approval(page).getByRole("button", { name: "Zatwierdź" }).click();
  const dialog = page.getByRole("dialog", { name: "Zatwierdzić wersję v2 A?" });
  await expect(dialog.getByRole("button", { name: "Zatwierdź wersję" })).toBeDisabled();
  await checkState(page, "approval dialog with warnings", { region: dialog });
  for (const box of await dialog.getByRole("checkbox").all()) await box.click();
  await dialog.getByRole("button", { name: "Zatwierdź wersję" }).click();
  await expect(dialog).toHaveCount(0);
  await expect(approval(page)).toContainText("zatwierdzenie: Anna Kowal");
  await expect(page.locator('[data-slot="toast"]')).toHaveCount(0, { timeout: 15_000 });
  await checkState(page, "ŻM-04 v2 approved", { region: approval(page) });
  await expect(history(page)).toContainText("Potwierdzone ostrzeżenia:");
  await checkState(page, "history after the approval", { region: history(page) });
});

test("US2: a return needs a comment, and ML-09 v2 shows its earlier return", async ({ page }) => {
  test.setTimeout(60_000);
  await signedInAs(page, PEOPLE.senior);
  await page.goto(`/formulas/${formulaId("ŻM-04")}`);
  await approval(page).getByRole("button", { name: "Zwróć" }).click({ timeout: 15_000 });
  const dialog = page.getByRole("dialog", { name: "Zwrócić v2 A do poprawy?" });
  await dialog.getByRole("button", { name: "Zwróć do poprawy" }).click();
  await expect(dialog.getByText("Wpisz komentarz").first()).toBeVisible();
  await expect(dialog.getByRole("alert")).toBeFocused(); // the summary takes the focus a frame later
  // A text field always shows its focus ring; a summary focused by script does not always, so the
  // capture is taken where the user goes next, the comment field.
  await dialog.getByLabel("Komentarz dla autora").focus();
  await page.mouse.move(0, 0); // the pointer left on "Zwróć do poprawy" would capture its hover state
  // The error summary alone: the dialog's field and buttons render their focus and hover differently
  // from run to run in CI, the summary does not.
  await checkState(page, "return without a comment", { region: dialog.getByRole("alert") });

  await signedInAs(page, PERSON_IDS.magdalena);
  await page.goto(`/formulas/${formulaId("ML-09")}`);
  await expect(approval(page)).toContainText("Zwrócona do poprawy 26 lis 2026 – Anna Kowal", { timeout: 15_000 });
  await checkState(page, "ML-09 v2 returned with a comment", { region: approval(page) });
  await expect(history(page).getByRole("row")).toHaveCount(3);
  await checkState(page, "ML-09 v2 history", { region: history(page) });
});

test("US1 and US2: KN-07 v3 submitted, withdrawn, submitted again and refused by the internal limit", async ({ page }) => {
  test.setTimeout(180_000); // five states and a change of person; the pinned container runs it under emulation
  await signedInAs(page, PEOPLE.technologist);
  await page.goto(`/formulas/${formulaId("KN-07")}?version=${versionId("KN-07", "3A")}`);
  await expect(approval(page).getByRole("button", { name: "Prześlij do zatwierdzenia" })).toBeVisible({ timeout: 15_000 });
  await changeLine(page, "S-001 Woda demineralizowana", "A", { qs: true });
  await approval(page).getByRole("button", { name: "Prześlij do zatwierdzenia" }).click();
  await expect(approval(page)).toContainText("czeka na decyzję recenzenta");
  await expect(approval(page)).toContainText("Wersję zatwierdza recenzent, który jej nie edytował.");
  await expect(page.getByRole("button", { name: /^Dodaj fazę/ })).toHaveCount(0);
  await noToasts(page);
  await checkState(page, "submitted with the composition locked", { region: approval(page) });

  await approval(page).getByRole("button", { name: "Wycofaj" }).click();
  await page.getByRole("alertdialog", { name: "Wycofać v3 A do szkicu?" }).getByRole("button", { name: "Wycofaj do szkicu" }).click();
  await expect(approval(page)).toContainText("v3 A · autor: Tomasz Wróbel");
  await noToasts(page);
  await checkState(page, "withdrawn to a draft", { region: approval(page) });

  await approval(page).getByRole("button", { name: "Prześlij do zatwierdzenia" }).click();
  await expect(approval(page)).toContainText("czeka na decyzję recenzenta");
  await switchTo(page, "Tomasz Wróbel", "Anna Kowal – Senior technolog");
  await approval(page).getByRole("button", { name: "Zatwierdź" }).click();
  await expect(approval(page).getByRole("alert")).toContainText("Phenoxyethanol przekracza limit wewnętrzny 0,800 % – wymaga przyjętego odstępstwa.");
  await noToasts(page);
  await checkState(page, "approval refused by the internal limit", { region: approval(page) });
});

test("US3: the list shows a deviation to decide; one rejected, a new one accepted and lapsed", async ({ page }) => {
  test.setTimeout(240_000); // five states and six changes of person; the pinned container runs it under emulation
  const request = async (justification: string) => {
    await limits(page).getByRole("button", { name: "Poproś o odstępstwo: Phenoxyethanol" }).click();
    const dialog = page.getByRole("dialog", { name: "Odstępstwo: Phenoxyethanol", exact: true });
    await dialog.getByLabel("Uzasadnienie").fill(justification);
    await dialog.getByRole("button", { name: "Poproś o odstępstwo" }).click();
    await expect(dialog).toHaveCount(0);
  };
  await signedInAs(page, PEOPLE.technologist);
  await page.goto(`/formulas/${formulaId("KN-07")}?version=${versionId("KN-07", "3A")}`);
  await expect(limits(page)).toBeVisible({ timeout: 15_000 });
  await request("Konserwacja przy pH 6,0 wymaga 0,90 %.");

  await switchTo(page, "Tomasz Wróbel", "dr Piotr Nowicki – Kierownik R&D");
  await page.getByRole("link", { name: "Receptury" }).first().click();
  const list = page.getByRole("table", { name: "Receptury" });
  await expect(list.getByRole("row").filter({ hasText: "KN-07" })).toContainText("Odstępstwo do decyzji");
  await noToasts(page);
  await checkState(page, "list with a deviation to decide", { region: list });
  await page.locator('[aria-haspopup="menu"]').filter({ hasText: "W toku" }).click(); // the filter, not the column header
  await page.getByRole("menuitemcheckbox", { name: /Odstępstwo do decyzji/ }).click();
  await page.keyboard.press("Escape");
  await expect(list.getByRole("row")).toHaveCount(2);
  await checkState(page, "list filtered by a deviation to decide", { region: list });
  // v3 A waits for the decision and is still a draft: KN-07 matches "Szkic" too (T-03, #27 R3-3).
  await page.locator('[aria-haspopup="menu"]').filter({ hasText: "W toku" }).click();
  await page.getByRole("menuitemcheckbox", { name: /Odstępstwo do decyzji/ }).click();
  await page.getByRole("menuitemcheckbox", { name: /Szkic/ }).click();
  await page.keyboard.press("Escape");
  await expect(list.getByRole("row").filter({ hasText: "KN-07" })).toHaveCount(1);
  await checkState(page, "list filtered by drafts with a deviation to decide", { region: list });

  await list.getByRole("link", { name: "KN-07" }).click();
  // KN-07 opens with v3 B, changed last (US-06); "Wersje" marks v3 A, which waits for the decision.
  const v3a = page.getByRole("region", { name: "Wersje", exact: true }).getByRole("row").filter({ hasText: "Odstępstwo do decyzji" });
  await v3a.getByRole("button", { name: "Pokaż v3 A" }).click();
  await limits(page).getByRole("button", { name: "Odrzuć odstępstwo: Phenoxyethanol" }).click();
  const reject = page.getByRole("dialog", { name: "Odrzucić odstępstwo: Phenoxyethanol?" });
  await reject.getByLabel("Komentarz").fill("Najpierw sprawdźcie 0,80 % z drugim konserwantem.");
  await reject.getByRole("button", { name: "Odrzuć odstępstwo" }).click();
  await expect(reject).toHaveCount(0);
  await expect(limitRow(page, "Phenoxyethanol")).toContainText("Odstępstwo odrzucone");
  await noToasts(page);
  await checkState(page, "deviation rejected with its comment", { region: limits(page) });

  await switchTo(page, "dr Piotr Nowicki", "Tomasz Wróbel – Technolog");
  await request("Drugi konserwant nie wystarcza przy pH 6,0.");
  await switchTo(page, "Tomasz Wróbel", "dr Piotr Nowicki – Kierownik R&D");
  await limits(page).getByRole("button", { name: "Przyjmij odstępstwo: Phenoxyethanol" }).click();
  await page.getByRole("alertdialog", { name: "Przyjąć odstępstwo: Phenoxyethanol?" }).getByRole("button", { name: "Przyjmij odstępstwo" }).click();
  await expect(limitRow(page, "Phenoxyethanol")).toContainText("Odstępstwo przyjęte");
  await switchTo(page, "dr Piotr Nowicki", "Tomasz Wróbel – Technolog");
  await changeLine(page, "S-011 PHENOXETOL-P", "C", { share: "0,95" });
  await expect(limitRow(page, "Phenoxyethanol")).toContainText("Odstępstwo wygasło");
  await noToasts(page);
  await checkState(page, "deviation lapsed after the total rose", { region: limits(page) });
});
