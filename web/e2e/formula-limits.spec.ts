import type { Page } from "@playwright/test";
import { PEOPLE, signedInAs } from "./session";
import { checkState, expect, test } from "./state";

// US-04 (#17) the limit check of a composition (US1), the product type of a draft (US2) and the
// compliance flag of an approved version (US3). The confirmation of a lower limit (US4) is in
// ingredient.spec.ts.

/** "Limity składników" under the total: the state's subject, below the fold. */
const limits = (page: Page) => page.getByRole("region", { name: "Limity składników" });
const row = (page: Page, inci: string) => limits(page).getByRole("row").filter({ hasText: inci });
const sidebar = (page: Page) => page.locator('[data-sidebar="sidebar"]');
/** The sample data lives until a reload, so a test that changed it moves on by links, never by goto. */
const openFromSidebar = (page: Page, name: string) => sidebar(page).getByRole("link", { name }).click();

async function closeToasts(page: Page) {
  await expect(page.locator('[data-slot="toast"]')).toHaveCount(0, { timeout: 15_000 });
}

async function changeS011(page: Page, share: string) {
  await page.getByRole("button", { name: "Akcje: S-011 PHENOXETOL-P w fazie C" }).click();
  await page.getByRole("menuitem", { name: "Zmień" }).click();
  const dialog = page.getByRole("dialog", { name: "Zmień S-011 PHENOXETOL-P" });
  await dialog.getByLabel("Udział % w/w").fill(share);
  await dialog.getByRole("button", { name: "Zapisz linię" }).click();
  await expect(dialog).toHaveCount(0);
}

test("US1: KN-07 v3's limits, the internal excess first, then the legal one", async ({ page }) => {
  test.setTimeout(60_000);
  await signedInAs(page, PEOPLE.technologist);
  await page.goto("/formulas/KN-07");
  await expect(row(page, "Phenoxyethanol")).toContainText("Przekroczony limit wewnętrzny o 0,100 %");
  await expect(page.getByRole("table", { name: "Skład receptury KN-07 v3 A" }).getByRole("row").filter({ hasText: "S-011" })).toContainText(
    "Przekroczony limit wewnętrzny",
  );
  await checkState(page, "KN-07 v3 limits", { region: limits(page) });

  await changeS011(page, "0,8");
  await expect(row(page, "Phenoxyethanol")).toContainText("W limicie");
  await expect(page.getByRole("table", { name: "Skład receptury KN-07 v3 A" }).getByRole("row").filter({ hasText: "S-011" })).not.toContainText("Przekroczony");
  await closeToasts(page);
  await checkState(page, "equal to the internal limit", { region: limits(page) });

  await changeS011(page, "1,2");
  await expect(row(page, "Phenoxyethanol")).toContainText("Przekroczony limit prawny o 0,200 %");
  await closeToasts(page);
  await checkState(page, "legal limit exceeded", { region: limits(page) });
});

test("US2: the author changes KN-07 v3 to rinse-off after a confirmation", async ({ page }) => {
  await signedInAs(page, PEOPLE.technologist);
  await page.goto("/formulas/KN-07");
  await expect(row(page, "Phenoxyethanol")).toContainText("Przekroczony limit wewnętrzny");
  await page.getByRole("button", { name: "Zmień typ produktu" }).click();
  const confirmation = page.getByRole("alertdialog", { name: "Zmienić typ produktu v3 A na rinse-off?" });
  await expect(confirmation).toBeVisible();
  // the dialog only: the page behind it scrolls by a varying amount when the dialog opens
  await checkState(page, "product type confirmation", { region: confirmation });
  await page.getByRole("alertdialog").getByRole("button", { name: "Zmień typ produktu" }).click();
  await expect(page.getByRole("alertdialog")).toHaveCount(0);
  await expect(row(page, "Phenoxyethanol")).toContainText("W limicie");
  await closeToasts(page);
  await checkState(page, "rinse-off limits", { region: limits(page) });

  // the list shows the version in force (v2, leave-on), not the changed draft (AC US2/5)
  await openFromSidebar(page, "Receptury");
  const kn07 = page.getByRole("table", { name: "Receptury" }).getByRole("row").filter({ hasText: "KN-07" });
  await expect(kn07).toContainText("leave-on");
  await checkState(page, "list keeps the type in force");
});

test("US1: a submitted version keeps the approval hints", async ({ page }) => {
  await signedInAs(page, PEOPLE.head);
  await page.goto("/formulas/ŻM-04");
  await expect(page.getByRole("table", { name: "Skład receptury ŻM-04 v2 A" })).toBeVisible();
  await expect(row(page, "Citric Acid")).toContainText("do potwierdzenia przez zatwierdzającego");
  await checkState(page, "ŻM-04 v2 submitted limits", { region: limits(page) });
});

test("US3: BL-05's compliance flag explained; KR-15 approved with a deviation", async ({ page }) => {
  test.setTimeout(60_000); // three pages, each with "Skład", its limits and "Partia"
  await signedInAs(page, PEOPLE.regulatory);
  await page.goto("/formulas/BL-05");
  await expect(page.getByRole("alert")).toContainText("Xanthan Gum 1,800 % – zatwierdzono przy limicie 2,000 %, aktualny limit wewnętrzny 1,500 %");
  await expect(row(page, "Xanthan Gum")).toContainText("Niezgodny z aktualnym limitem");
  await checkState(page, "BL-05 not compliant");
  await checkState(page, "BL-05 limits", { region: limits(page) });

  await page.goto("/formulas/KR-15");
  await expect(row(page, "Phenoxyethanol")).toContainText("zatwierdzono z odstępstwem");
  await checkState(page, "KR-15 limits", { region: limits(page) });

  // a superseded version: the state alone, no flag (AC US3/7)
  await page.goto("/formulas/KN-07?version=1");
  await expect(page.getByRole("table", { name: "Skład receptury KN-07 v1" })).toBeVisible();
  await expect(row(page, "Phenoxyethanol")).toContainText("Przekroczony limit wewnętrzny o 0,100 %");
  await expect(page.getByRole("alert")).toHaveCount(0);
  await checkState(page, "KN-07 v1 superseded limits", { region: limits(page) });
});

test("US3: the flag disappears when regulatory raises the limit back", async ({ page }) => {
  test.setTimeout(60_000);
  await signedInAs(page, PEOPLE.regulatory);
  await page.goto("/ingredients/xanthan-gum/limits/internal/leave-on");
  await page.getByLabel("Maksymalne stężenie (% w/w)").fill("2");
  await page.getByRole("button", { name: "Zapisz limit" }).click();
  // The save's own result, not the form's heading "Xanthan Gum: limit …": the test moved on before
  // the save ended, and a notice that appears later stays through checkState (#38).
  await expect(page.locator('[data-slot="toast"]').filter({ hasText: "Zapisano limit: wewnętrzny Leave-on" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 1, name: "Xanthan Gum", exact: true })).toBeVisible();
  await closeToasts(page);
  await openFromSidebar(page, "Receptury");
  const bl05 = page.getByRole("table", { name: "Receptury" }).getByRole("row").filter({ hasText: "BL-05" });
  await expect(bl05).not.toContainText("Niezgodna z aktualnym limitem");
  // The table, not the page: the page capture after moving through the sidebar differed between CI runs (#20 review).
  await checkState(page, "list without the flag", { region: page.getByRole("table", { name: "Receptury" }) });
  await bl05.getByRole("link", { name: "BL-05" }).click();
  await expect(row(page, "Xanthan Gum")).toContainText("W limicie");
  await expect(page.getByRole("alert")).toHaveCount(0);
  // The toast of the saved limit leaves first, so the capture shows the page, not the notice (#29 review R2-1).
  await expect(page.locator('[data-slot="toast"]')).toHaveCount(0, { timeout: 15_000 });
  await checkState(page, "BL-05 compliant again");
});
