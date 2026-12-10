import type { Page } from "@playwright/test";
import { PEOPLE, signedInAs } from "./session";
import { checkState, expect, test } from "./state";
import { formulaId, PERSON_IDS, versionId } from "./ids";

// US-06 (#29) parallel variants and the comparison of two variants (FR-32, FR-36): KN-07 has v2
// in force, v3 A (draft, Tomasz Wróbel) and v3 B (submitted, Kamil Duda). Every state captures its
// section, table or dialog ({ region }); the pointer leaves controls before a capture.

const versions = (page: Page) => page.getByRole("region", { name: "Wersje", exact: true });
const approval = (page: Page) => page.getByRole("region", { name: "Zatwierdzanie", exact: true });
const limits = (page: Page) => page.getByRole("table", { name: "Limity składników" });
const noToasts = (page: Page) => expect(page.locator('[data-slot="toast"]')).toHaveCount(0, { timeout: 15_000 });

/** Opens a line's menu in "Skład" and chooses an item. */
async function lineMenu(page: Page, line: string, item: string) {
  await page.getByRole("button", { name: `Akcje: ${line}` }).click();
  await page.getByRole("menuitem", { name: item }).click();
  await expect(page.getByRole("menu")).toHaveCount(0);
}

/** Ticks two rows of "Wersje" and opens "Porównanie". */
async function compare(page: Page, first: string, second: string) {
  const table = versions(page).getByRole("table");
  await table.getByRole("checkbox", { name: `Porównaj ${first}` }).click();
  await table.getByRole("checkbox", { name: `Porównaj ${second}` }).click();
  await versions(page).getByRole("link", { name: "Porównaj" }).click();
}

test("US1 and US3: a new variant from v2, then v3 A and v3 B compared", async ({ page }) => {
  test.setTimeout(240_000); // nine states; the pinned container runs it under emulation
  await signedInAs(page, PEOPLE.technologist);
  await page.goto(`/formulas/${formulaId("KN-07")}`);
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
  await expect(page).toHaveURL(`/formulas/${formulaId("KN-07")}/compare?left=${versionId("KN-07", "3A")}&right=${versionId("KN-07", "3B")}`);
  const comparison = page.getByRole("table", { name: "Porównanie v3 A i v3 B" });
  await expect(comparison.getByRole("row").filter({ hasText: "S-011" })).toContainText("inny udział −0,300");
  // v3 A 99,980 % beside v3 B 100,000 % (T-03, FR-36)
  await expect(comparison.getByRole("row", { name: /Suma % w\/w/ })).toContainText("inna suma +0,020");
  await checkState(page, "comparison of v3 A and v3 B", { region: comparison });
  // The whole page once: header, actions and the table together (layout and density).
  await checkState(page, "comparison page");

  await page.getByRole("button", { name: "Zamień strony" }).click();
  const swapped = page.getByRole("table", { name: "Porównanie v3 B i v3 A" });
  await expect(swapped.getByRole("row").filter({ hasText: "S-011" })).toContainText("inny udział +0,300");
  await expect(swapped.getByRole("row", { name: /Suma % w\/w/ })).toContainText("inna suma −0,020");
  await page.mouse.move(0, 0);
  await checkState(page, "comparison with swapped sides", { region: swapped });

  // The sample data lives until a reload, so v3 C is reached by links.
  await page.getByRole("link", { name: "Wróć do receptury" }).click();
  await compare(page, "v3 C", "v2");
  await expect(page.getByText("Brak różnic")).toBeVisible({ timeout: 15_000 });
  await checkState(page, "comparison without differences", { region: page.getByRole("alert").filter({ hasText: "Brak różnic" }) });

  // v3 C loses a line and moves another to phase A, then differs from v2 by line and by phase.
  await page.getByRole("link", { name: "Wróć do receptury" }).click();
  await expect(page.getByRole("table", { name: "Skład receptury KN-07 v3 C" })).toBeVisible();
  await lineMenu(page, "S-005 HyaluronLow w fazie A", "Usuń");
  await expect(page.getByText("Usunięto S-005 HyaluronLow z fazy A")).toBeVisible();
  await lineMenu(page, "S-016 Kwas cytrynowy 50% w fazie C", "Zmień");
  const line = page.getByRole("dialog", { name: "Zmień S-016 Kwas cytrynowy 50%" });
  await line.getByLabel("Faza").click();
  await page.getByRole("option", { name: "Faza A · wodna" }).click();
  await line.getByRole("button", { name: "Zapisz linię" }).click();
  await expect(line).toHaveCount(0);
  await noToasts(page);
  await compare(page, "v3 C", "v2");
  const markers = page.getByRole("table", { name: "Porównanie v2 i v3 C" });
  await expect(markers.getByRole("row").filter({ hasText: "S-005" })).toContainText("tylko w v2");
  await expect(markers.getByRole("row").filter({ hasText: "S-016" })).toContainText("inna faza");
  await page.mouse.move(0, 0);
  await checkState(page, "comparison with a line on one side and one in another phase", { region: markers });
});

test("US3: Porównanie of an unknown version, and none for marketing", async ({ page }) => {
  await signedInAs(page, PEOPLE.senior);
  await page.goto(`/formulas/${formulaId("KN-07")}/compare?left=${versionId("KN-07", "3A")}&right=00000003-0000-4000-8000-999999999999`);
  const empty = page.locator('[data-slot="empty"]');
  await expect(empty).toContainText("Nie ma czego porównać", { timeout: 15_000 });
  await checkState(page, "comparison of an unknown version", { region: empty });

  await signedInAs(page, PEOPLE.marketing);
  await page.goto(`/formulas/${formulaId("KN-07")}/compare?left=${versionId("KN-07", "1")}&right=${versionId("KN-07", "2")}`);
  await expect(page.getByRole("heading", { level: 1, name: "Brak dostępu" })).toBeVisible({ timeout: 15_000 });
  await checkState(page, "comparison not for marketing", { region: empty });
});

test("US1: TN-03 starts a variant from a chosen open variant, and stops at Z", async ({ page }) => {
  test.setTimeout(120_000);
  await signedInAs(page, PERSON_IDS.kamil);
  await page.goto(`/formulas/${formulaId("TN-03")}`);
  await versions(page).getByRole("button", { name: "Nowy wariant" }).click({ timeout: 15_000 });
  const create = page.getByRole("dialog", { name: "Utworzyć wariant v1 B?" });
  await expect(create.getByLabel("Kopia wariantu")).toContainText("v1 A · Szkic · Kamil Duda");
  // The whole dialog renders differently from run to run in the container (its focus ring and
  // translucent edge), so the capture is the source field alone, at rest.
  await create.getByLabel("Kopia wariantu").evaluate((field) => (field as HTMLElement).blur());
  await page.mouse.move(0, 0);
  await checkState(page, "new variant from a chosen open variant", { region: create.locator('[data-slot="field"]').first() });
  await create.getByRole("button", { name: "Anuluj" }).click();
  await expect(create).toHaveCount(0);

  // Variants B…Z through the mock API in the page, then the formula again by links (a reload resets the mock).
  await page.evaluate(
    async ({ formula, source }) => {
      for (let i = 0; i < 25; i += 1) {
        const body = JSON.stringify({ sourceFormulaVersionId: source });
        const response = await fetch(`/v1/formulas/${formula}/variants`, { method: "POST", headers: { "Content-Type": "application/json" }, body });
        if (!response.ok) throw new Error(`variant ${i}: ${response.status}`);
      }
    },
    { formula: formulaId("TN-03"), source: versionId("TN-03", "1A") },
  );
  await page.getByRole("link", { name: "Receptury" }).first().click();
  await page.getByRole("table", { name: "Receptury" }).getByRole("link", { name: "TN-03" }).click();
  await expect(versions(page).getByRole("button", { name: "Nowy wariant" })).toBeDisabled({ timeout: 15_000 });
  await expect(versions(page)).toContainText("Wersja ma już warianty A–Z.");
  await page.mouse.move(0, 0);
  await checkState(page, "new variant disabled after Z", { region: versions(page).getByRole("button", { name: "Nowy wariant" }).locator("..") });
});

test("US2: approving v3 B closes v3 A as not selected", async ({ page }) => {
  test.setTimeout(180_000);
  // Tomasz Wróbel asks for a deviation on v3 A first, so its request expires with the variant (AC US2/3).
  await signedInAs(page, PEOPLE.technologist);
  await page.goto(`/formulas/${formulaId("KN-07")}`);
  await limits(page).getByRole("button", { name: "Poproś o odstępstwo: Phenoxyethanol" }).click({ timeout: 15_000 });
  const request = page.getByRole("dialog", { name: "Odstępstwo: Phenoxyethanol", exact: true });
  await request.getByLabel("Uzasadnienie").fill("Konserwacja przy pH 6,0 wymaga 0,90 %.");
  await request.getByRole("button", { name: "Poproś o odstępstwo" }).click();
  await expect(request).toHaveCount(0);
  await page.getByRole("button", { name: /Tomasz Wróbel/ }).click();
  await page.getByRole("menuitem", { name: "Anna Kowal – Senior technolog" }).click();
  await expect(page.getByRole("button", { name: /Anna Kowal/ })).toBeVisible();
  await expect(page.getByRole("table", { name: "Skład receptury KN-07 v3 B" })).toBeVisible({ timeout: 15_000 });
  await noToasts(page); // the request's and the person's notices leave before the dialog opens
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

  await expect(limits(page).getByRole("row").filter({ hasText: "Phenoxyethanol" })).toContainText("Prośba wygasła");
  await expect(page.getByRole("table", { name: "Historia wersji v3 A" })).toContainText("Phenoxyethanol – wariant niewybrany");
  await noToasts(page);
  await checkState(page, "expired deviation request of v3 A", { region: limits(page) });
});

test("US4: the formula list summarises the variants of KN-07", async ({ page }) => {
  await signedInAs(page, PEOPLE.senior);
  await page.goto("/formulas");
  const kn07 = page.getByRole("table", { name: "Receptury" }).getByRole("row").filter({ hasText: "KN-07" });
  await expect(kn07).toContainText("v3: 2 warianty", { timeout: 15_000 });
  await expect(kn07).toContainText("Kamil Duda, Tomasz Wróbel");
  await checkState(page, "KN-07 with two variants on the list", { region: kn07 });
});
