import type { Page } from "@playwright/test";
import { PEOPLE, signedInAs } from "./session";
import { checkState, expect, test } from "./state";
import { formulaId, versionId } from "./ids";

// US-07 (#18) "Partia" of a formula's page: the masses of a batch (US1), without a cost since
// CR-002 (#24). The section is below the fold, so every state captures the section alone ({ region }).

const batch = (page: Page) => page.getByRole("region", { name: "Partia", exact: true });
const row = (page: Page, text: string) => batch(page).getByRole("row").filter({ hasText: text });

test("US1: KN-07 v3 at 5 kg and 250 kg with masses and no cost", async ({ page }) => {
  test.setTimeout(60_000);
  await signedInAs(page, PEOPLE.technologist);
  await page.goto(`/formulas/${formulaId("KN-07")}`);
  await expect(row(page, "S-001 Woda")).toContainText("3611,5 g", { timeout: 15_000 });
  await expect(row(page, "Suma mas")).toContainText("4999,0 g");
  await expect(batch(page)).not.toContainText("zł");
  await expect(batch(page)).toContainText("Skład nie sumuje się do 100 % – masy nie dają pełnej partii");
  await checkState(page, "KN-07 v3 at 5 kg", { region: batch(page) });

  await batch(page).getByRole("button", { name: "250 kg" }).click();
  await expect(row(page, "S-001 Woda")).toContainText("180,575 kg");
  await expect(page).toHaveURL(/batch=250kg/);
  await checkState(page, "KN-07 v3 at 250 kg", { region: batch(page) });

  const field = batch(page).getByLabel("Wielkość partii", { exact: true });
  await field.fill("0");
  await expect(batch(page).getByText("Partia musi mieć co najmniej 1 g")).toHaveCount(1);
  await expect(row(page, "S-001 Woda")).toContainText("180,575 kg");
  await checkState(page, "batch size refused", { region: batch(page) });
});

test("US1: KN-07 v2 with water q.s. totals the batch within rounding", async ({ page }) => {
  await signedInAs(page, PEOPLE.head);
  await page.goto(`/formulas/${formulaId("KN-07")}?version=${versionId("KN-07", "2")}&batch=1.5kg`);
  await expect(row(page, "Suma mas")).toContainText("1500,1 g", { timeout: 15_000 }); // each line rounded to 0,1 g: +0,1 g
  await expect(batch(page)).not.toContainText("Skład nie sumuje się");
  await checkState(page, "KN-07 v2 at 1,5 kg", { region: batch(page) });
});

test("US1: a q.s. water line without a share has no mass", async ({ page }) => {
  test.setTimeout(60_000);
  await signedInAs(page, PEOPLE.technologist);
  await page.goto(`/formulas/${formulaId("KN-07")}`);
  await page.getByRole("button", { name: "Akcje: S-001 Woda demineralizowana w fazie A" }).click();
  await page.getByRole("menuitem", { name: "Zmień" }).click();
  const dialog = page.getByRole("dialog", { name: "Zmień S-001 Woda demineralizowana" });
  await dialog.getByRole("checkbox", { name: /q\.s\./ }).click();
  await dialog.getByRole("button", { name: "Zapisz linię" }).click();
  await expect(dialog).toHaveCount(0);
  await page.getByRole("button", { name: "Akcje: S-006 MCT Oil w fazie B" }).click();
  await page.getByRole("menuitem", { name: "Zmień" }).click();
  const oil = page.getByRole("dialog", { name: "Zmień S-006 MCT Oil" });
  await oil.getByLabel("Udział % w/w").fill("81");
  await oil.getByRole("button", { name: "Zapisz linię" }).click();
  await expect(oil).toHaveCount(0);
  await expect(batch(page)).toContainText("Woda q.s. nie ma masy, więc masy nie dają pełnej partii.");
  await expect(page.locator('[data-slot="toast"]')).toHaveCount(0, { timeout: 15_000 });
  await checkState(page, "q.s. without a share", { region: batch(page) });
});
