import type { Page } from "@playwright/test";
import { PEOPLE, signedInAs } from "./session";
import { checkState, expect, test } from "./state";

// US-05 (#20) the approval of a version on a formula's page: submit and withdraw (US1), approve or
// return (US2) and deviations from an internal limit (US3). The person changes through the account
// menu, which keeps the mock's data. Every state captures its section, table or dialog ({ region }).

const approval = (page: Page) => page.getByRole("region", { name: "Zatwierdzanie", exact: true });
const limits = (page: Page) => page.getByRole("table", { name: "Limity składników" });
const history = (page: Page) => page.getByRole("table", { name: /^Historia wersji v/ });
const limitRow = (page: Page, inci: string) => limits(page).getByRole("row").filter({ hasText: inci });

async function switchTo(page: Page, from: string, to: string) {
  await page.getByRole("button", { name: new RegExp(from) }).click();
  await page.getByRole("menuitem", { name: to }).click();
  await expect(page.getByRole("button", { name: new RegExp(to.split(" – ")[0]!) })).toBeVisible();
}

test("US1 and US3: KN-07 v3 refused at 99,980 %, a deviation requested and accepted", async ({ page }) => {
  test.setTimeout(120_000); // six states and a change of person; the pinned container runs it under emulation
  await signedInAs(page, PEOPLE.technologist);
  await page.goto("/formulas/KN-07");
  await expect(approval(page)).toContainText("Suma składu to 99,980 %; przesłać można tylko 100,00 % ±0,01 %.");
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
  await page.goto("/formulas/ŻM-04");
  await expect(approval(page).getByRole("button", { name: "Zatwierdź" })).toBeVisible();
  await checkState(page, "ŻM-04 v2 submitted for a reviewer", { region: approval(page) });

  await approval(page).getByRole("button", { name: "Zatwierdź" }).click();
  const dialog = page.getByRole("dialog", { name: "Zatwierdzić wersję v2?" });
  await expect(dialog.getByRole("button", { name: "Zatwierdź wersję" })).toBeDisabled();
  await checkState(page, "approval dialog with warnings", { region: dialog });
  for (const box of await dialog.getByRole("checkbox").all()) await box.click();
  await dialog.getByRole("button", { name: "Zatwierdź wersję" }).click();
  await expect(dialog).toHaveCount(0);
  await expect(approval(page)).toContainText("przez Anna Kowal; tylko do odczytu.");
  await expect(page.locator('[data-slot="toast"]')).toHaveCount(0, { timeout: 15_000 });
  await checkState(page, "ŻM-04 v2 approved", { region: approval(page) });
  await expect(history(page)).toContainText("Potwierdzone ostrzeżenia:");
  await checkState(page, "history after the approval", { region: history(page) });
});

test("US2: a return needs a comment, and ML-09 v2 shows its earlier return", async ({ page }) => {
  test.setTimeout(60_000);
  await signedInAs(page, PEOPLE.senior);
  await page.goto("/formulas/ŻM-04");
  await approval(page).getByRole("button", { name: "Zwróć" }).click();
  const dialog = page.getByRole("dialog", { name: "Zwrócić v2 do poprawy?" });
  await dialog.getByRole("button", { name: "Zwróć do poprawy" }).click();
  await expect(dialog.getByText("Wpisz komentarz").first()).toBeVisible();
  await expect(dialog.getByRole("alert")).toBeFocused(); // the summary takes the focus a frame later
  await checkState(page, "return without a comment", { region: dialog });

  await signedInAs(page, "u-magdalena-sowa");
  await page.goto("/formulas/ML-09");
  await expect(approval(page)).toContainText("Zwrócona do poprawy 26 lis 2026 – Anna Kowal");
  await checkState(page, "ML-09 v2 returned with a comment", { region: approval(page) });
  await expect(history(page).getByRole("row")).toHaveCount(3);
  await checkState(page, "ML-09 v2 history", { region: history(page) });
});
