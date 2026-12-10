import { useScenario } from "./scenario";
import { PEOPLE, signedInAs } from "./session";
import { checkState, expect, test } from "./state";
import { PERSON_IDS } from "./ids";

// US-03 (#14) US3 (FR-06, BR-12): a technologist creates a formula and lands on its draft v1 with
// phases A, B and C; the empty list offers the same action (#9 R4-2).

test("create a formula: errors, an existing number, then draft v1 with three empty phases", async ({ page }) => {
  await signedInAs(page, PERSON_IDS.kamil);
  await page.goto("/formulas");
  await page.getByRole("link", { name: "Nowa receptura" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Nowa receptura" })).toBeVisible();
  await page.getByRole("button", { name: "Utwórz recepturę" }).click();
  await expect(page.getByText("Podaj numer receptury").first()).toBeVisible();
  await expect(page.getByText("Wybierz typ produktu").first()).toBeVisible();
  await checkState(page, "new formula with errors");

  await page.getByLabel("Numer receptury").fill(" kn-07 ");
  await page.getByLabel("Nazwa").fill("Krem pod oczy");
  await page.getByRole("radio", { name: /leave-on/ }).click();
  await page.getByRole("button", { name: "Utwórz recepturę" }).click();
  await expect(page.getByText("Numer KN-07 jest już zajęty – numeru odrzuconej receptury też nie można użyć ponownie. Podaj inny numer.").first()).toBeVisible();
  await checkState(page, "existing number");

  await page.getByLabel("Numer receptury").fill("kr-16");
  await page.getByRole("button", { name: "Utwórz recepturę" }).click();
  await expect(page).toHaveURL(/\/formulas\/[0-9a-f-]{36}$/);
  await expect(page.getByRole("heading", { level: 1, name: "KR-16 Krem pod oczy" })).toBeVisible();
  await expect(page.getByRole("table", { name: "Skład receptury KR-16 v1 A" }).getByText("Faza nie ma jeszcze surowców.")).toHaveCount(3);
  await expect(page.getByRole("status", { name: "Suma składu" })).toContainText("Brakuje 100,000 %");
  await checkState(page, "new formula KR-16");
});

test("the empty formula list offers to create the first formula", async ({ page }) => {
  await useScenario(page, { formulas: "empty" });
  await signedInAs(page, PERSON_IDS.kamil);
  await page.goto("/formulas");
  await expect(page.getByText("Nie ma jeszcze receptur")).toBeVisible();
  await expect(page.getByRole("link", { name: "Nowa receptura" })).toHaveCount(2);
  await checkState(page, "empty list with the create action");
});

test("roles without the right see no create action and no form", async ({ page }) => {
  await signedInAs(page, PEOPLE.head);
  await page.goto("/formulas");
  await expect(page.getByRole("table", { name: "Receptury" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Nowa receptura" })).toHaveCount(0);
  await page.goto("/formulas/new");
  await expect(page.getByText("Brak dostępu")).toBeVisible();
  await checkState(page, "new formula, no access");
});
