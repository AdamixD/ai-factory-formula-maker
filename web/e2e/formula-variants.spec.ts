import type { Page } from "@playwright/test";
import { PEOPLE, signedInAs } from "./session";
import { checkState, expect, test } from "./state";

// US-06 (#29) parallel variants and the comparison of two variants (FR-32, FR-33): KN-07 has v2
// in force, v3 A (draft, Tomasz Wróbel) and v3 B (submitted, Kamil Duda). Every state captures its
// section, table or dialog ({ region }); the pointer leaves controls before a capture.

const versions = (page: Page) => page.getByRole("region", { name: "Wersje", exact: true });
const approval = (page: Page) => page.getByRole("region", { name: "Zatwierdzanie", exact: true });
const noToasts = (page: Page) => expect(page.locator('[data-slot="toast"]')).toHaveCount(0, { timeout: 15_000 });

test("US1 and US3: a new variant from v2, then v3 A and v3 B compared", async ({ page }) => {
  test.setTimeout(180_000); // five states; the pinned container runs it under emulation
  await signedInAs(page, PEOPLE.technologist);
  await page.goto("/formulas/KN-07");
  await expect(page.getByRole("table", { name: "Skład receptury KN-07 v3 A" })).toBeVisible({ timeout: 15_000 });
  await checkState(page, "KN-07 versions with two variants", { region: versions(page) });

  await versions(page).getByRole("button", { name: "Nowy wariant" }).click();
  const create = page.getByRole("dialog", { name: "Utworzyć wariant v3 C?" });
  await expect(create).toContainText("v2 · wersja obowiązująca");
  await page.mouse.move(0, 0);
  await checkState(page, "new variant dialog", { region: create });
  await create.getByRole("button", { name: "Utwórz wariant" }).click();
  await expect(create).toHaveCount(0);
  await expect(page.getByRole("table", { name: "Skład receptury KN-07 v3 C" })).toBeVisible();
  await expect(page.getByRole("table", { name: "Historia wersji v3 C" })).toContainText("z v2");
  await noToasts(page);

  const table = versions(page).getByRole("table");
  await table.getByRole("checkbox", { name: "Porównaj v3 A" }).click();
  await table.getByRole("checkbox", { name: "Porównaj v3 B" }).click();
  await expect(versions(page)).toContainText("Zaznaczone: v3 A i v3 B.");
  await page.mouse.move(0, 0);
  await checkState(page, "two variants ticked for the comparison", { region: versions(page) });

  await versions(page).getByRole("link", { name: "Porównaj" }).click();
  await expect(page).toHaveURL(/\/formulas\/KN-07\/compare\?left=v3A&right=v3B$/);
  const comparison = page.getByRole("table", { name: "Porównanie v3 A i v3 B" });
  await expect(comparison.getByRole("row").filter({ hasText: "S-011" })).toContainText("inny udział −0,300");
  await checkState(page, "comparison of v3 A and v3 B", { region: comparison });

  // The sample data lives until a reload, so v3 C is reached by links.
  await page.getByRole("link", { name: "Wróć do receptury" }).click();
  await table.getByRole("checkbox", { name: "Porównaj v3 C" }).click();
  await table.getByRole("checkbox", { name: "Porównaj v2" }).click();
  await versions(page).getByRole("link", { name: "Porównaj" }).click();
  await expect(page.getByText("Brak różnic")).toBeVisible({ timeout: 15_000 });
  await checkState(page, "comparison without differences", { region: page.getByRole("alert").filter({ hasText: "Brak różnic" }) });
});

test("US2: approving v3 B closes v3 A as not selected", async ({ page }) => {
  test.setTimeout(120_000);
  await signedInAs(page, PEOPLE.senior);
  await page.goto("/formulas/KN-07");
  await expect(page.getByRole("table", { name: "Skład receptury KN-07 v3 B" })).toBeVisible({ timeout: 15_000 });
  await approval(page).getByRole("button", { name: "Zatwierdź" }).click();
  const dialog = page.getByRole("dialog", { name: "Zatwierdzić wersję v3 B?" });
  await expect(dialog).toContainText("Zatwierdzenie zamknie jako niewybrane: v3 A (szkic).");
  await page.mouse.move(0, 0);
  await checkState(page, "approval dialog closing v3 A", { region: dialog });
  for (const box of await dialog.getByRole("checkbox").all()) await box.click();
  await dialog.getByRole("button", { name: "Zatwierdź wersję" }).click();
  await expect(dialog).toHaveCount(0);
  await noToasts(page);
  await expect(versions(page)).toContainText("Niewybrany");
  await checkState(page, "versions after v3 B was approved", { region: versions(page) });

  await versions(page).getByRole("button", { name: "Pokaż v3 A" }).click();
  await expect(approval(page)).toContainText("Zatwierdzono v3 (wariant B): Anna Kowal, 15 gru 2026.");
  await page.mouse.move(0, 0);
  await checkState(page, "v3 A not selected", { region: approval(page) });
});

test("US4: the formula list summarises the variants of KN-07", async ({ page }) => {
  await signedInAs(page, PEOPLE.senior);
  await page.goto("/formulas");
  const kn07 = page.getByRole("table", { name: "Receptury" }).getByRole("row").filter({ hasText: "KN-07" });
  await expect(kn07).toContainText("v3: 2 warianty", { timeout: 15_000 });
  await expect(kn07).toContainText("Kamil Duda, Tomasz Wróbel");
  await checkState(page, "KN-07 with two variants on the list", { region: kn07 });
});
