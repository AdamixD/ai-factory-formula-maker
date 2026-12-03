import type { Page } from "@playwright/test";
import { PEOPLE, signedInAs } from "./session";
import { checkState, expect, test } from "./state";

// US-04 (#17) the limit check of a composition (US1), the product type of a draft (US2) and the
// compliance flag of an approved version (US3). The confirmation of a lower limit (US4) is in
// ingredient.spec.ts.

/** "Limity składników" under the total: the state's subject, below the fold. */
const limits = (page: Page) => page.getByRole("region", { name: "Limity składników" });
const row = (page: Page, inci: string) => limits(page).getByRole("row").filter({ hasText: inci });

async function closeToasts(page: Page) {
  await expect(page.locator('[data-slot="toast"]')).toHaveCount(0, { timeout: 15_000 });
}

test("US1: KN-07 v3's limits, the internal excess first, then the legal one", async ({ page }) => {
  test.setTimeout(60_000);
  await signedInAs(page, PEOPLE.technologist);
  await page.goto("/formulas/KN-07");
  await expect(row(page, "Phenoxyethanol")).toContainText("Przekroczony limit wewnętrzny o 0,100 %");
  await expect(page.getByRole("table", { name: "Skład receptury KN-07 v3" }).getByRole("row").filter({ hasText: "S-011" })).toContainText(
    "Przekroczony limit wewnętrzny",
  );
  await checkState(page, "KN-07 v3 limits", { region: limits(page) });

  await page.getByRole("button", { name: "Akcje: S-011 PHENOXETOL-P w fazie C" }).click();
  await page.getByRole("menuitem", { name: "Zmień" }).click();
  const dialog = page.getByRole("dialog", { name: "Zmień S-011 PHENOXETOL-P" });
  await dialog.getByLabel("Udział % w/w").fill("1,2");
  await dialog.getByRole("button", { name: "Zapisz linię" }).click();
  await expect(dialog).toHaveCount(0);
  await expect(row(page, "Phenoxyethanol")).toContainText("Przekroczony limit prawny o 0,200 %");
  await closeToasts(page);
  await checkState(page, "legal limit exceeded", { region: limits(page) });
});

test("US2: the author changes KN-07 v3 to rinse-off after a confirmation", async ({ page }) => {
  await signedInAs(page, PEOPLE.technologist);
  await page.goto("/formulas/KN-07");
  await expect(row(page, "Phenoxyethanol")).toContainText("Przekroczony limit wewnętrzny");
  await page.getByRole("button", { name: "Zmień typ produktu" }).click();
  await expect(page.getByRole("alertdialog", { name: "Zmienić typ produktu v3 na rinse-off?" })).toBeVisible();
  await checkState(page, "product type confirmation");
  await page.getByRole("alertdialog").getByRole("button", { name: "Zmień typ produktu" }).click();
  await expect(page.getByRole("alertdialog")).toHaveCount(0);
  await expect(row(page, "Phenoxyethanol")).toContainText("W limicie");
  await closeToasts(page);
  await checkState(page, "rinse-off limits", { region: limits(page) });
});

test("US3: BL-05's compliance flag explained; KR-15 approved with a deviation", async ({ page }) => {
  await signedInAs(page, PEOPLE.regulatory);
  await page.goto("/formulas/BL-05");
  await expect(page.getByRole("alert")).toContainText("Xanthan Gum 1,800 % – zatwierdzono przy limicie 2,000 %, aktualny limit wewnętrzny 1,500 %");
  await expect(row(page, "Xanthan Gum")).toContainText("niezgodny z aktualnym limitem");
  await checkState(page, "BL-05 not compliant");
  await checkState(page, "BL-05 limits", { region: limits(page) });

  await page.goto("/formulas/KR-15");
  await expect(row(page, "Phenoxyethanol")).toContainText("zatwierdzono z odstępstwem");
  await checkState(page, "KR-15 limits", { region: limits(page) });
});
