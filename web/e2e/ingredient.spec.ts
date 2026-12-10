import { PEOPLE, signedInAs } from "./session";
import { checkState, expect, test } from "./state";
import { ingredientId } from "./ids";

// US-02 US4 (FR-28, BR-21, BR-23): regulatory keeps the ingredients and their limits.
test.beforeEach(async ({ page }) => {
  await signedInAs(page, PEOPLE.regulatory);
});

const limits = (page: import("@playwright/test").Page, inci: string) => page.getByRole("table", { name: `Limity składnika ${inci}` }).locator("tbody tr");

test("set a missing limit: errors, then saved", async ({ page }) => {
  await page.goto(`/ingredients/${ingredientId("Ethylhexylglycerin")}`);
  await expect(limits(page, "Ethylhexylglycerin")).toHaveCount(4);
  await checkState(page, "ingredient for regulatory");
  await page.getByRole("button", { name: "Akcje: limit wewnętrzny Leave-on" }).click();
  await expect(page.getByRole("menuitem", { name: "Edytuj limit" })).toBeVisible();
  await checkState(page, "limit actions menu");
  await page.getByRole("menuitem", { name: "Edytuj limit" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Ethylhexylglycerin: limit wewnętrzny Leave-on" })).toBeVisible();
  await page.getByLabel("Maksymalne stężenie (% w/w)").fill("0,0005");
  await page.getByRole("button", { name: "Zapisz limit" }).click();
  await expect(page.getByText("Podaj źródło limitu, np. CosIng – zał. V").first()).toBeVisible();
  await checkState(page, "limit form with errors");
  await page.getByLabel("Maksymalne stężenie (% w/w)").fill("0,3");
  await page.getByLabel("Źródło").fill("PR-RD-04 pkt 5.1");
  await page.getByRole("button", { name: "Zapisz limit" }).click();
  await expect(limits(page, "Ethylhexylglycerin").nth(1)).toContainText("0,300 %");
  await checkState(page, "limit saved");
});

test("lower a limit after a confirmation", async ({ page }) => {
  await page.goto(`/ingredients/${ingredientId("Phenoxyethanol")}/limits/internal/leave_on`);
  await page.getByLabel("Maksymalne stężenie (% w/w)").fill("0,7");
  await page.getByRole("button", { name: "Zapisz limit" }).click();
  await expect(page.getByRole("alertdialog")).toContainText("z 0,800 % na 0,700 %");
  await expect(page.getByRole("alertdialog")).toContainText("Niezgodne z aktualnym limitem będą: KN-07 v2 i KR-15 v1."); // US-04
  await checkState(page, "lower limit dialog");
  await page.getByRole("button", { name: "Obniż limit" }).click();
  await expect(limits(page, "Phenoxyethanol").nth(1)).toContainText("0,700 %");
  await checkState(page, "lowered limit");
});

test("lowering a limit names an already flagged formula, or none (US-04)", async ({ page }) => {
  await page.goto(`/ingredients/${ingredientId("Xanthan Gum")}/limits/internal/leave_on`);
  await page.getByLabel("Maksymalne stężenie (% w/w)").fill("1,4");
  await page.getByRole("button", { name: "Zapisz limit" }).click();
  await expect(page.getByRole("alertdialog")).toContainText("Niezgodne z aktualnym limitem będą: BL-05 v1.");
  await checkState(page, "lower limit names a flagged formula");
  await page.getByRole("alertdialog").getByRole("button", { name: "Anuluj" }).click();
  await expect(page.getByRole("alertdialog")).toHaveCount(0);

  await page.goto(`/ingredients/${ingredientId("Glycerin")}/limits/internal/leave_on`);
  await page.getByLabel("Maksymalne stężenie (% w/w)").fill("10");
  await page.getByRole("button", { name: "Zapisz limit" }).click();
  await expect(page.getByRole("alertdialog")).toContainText("Żadna zatwierdzona receptura nie stanie się niezgodna z aktualnym limitem.");
  await checkState(page, "lower limit affects no formula");
});

test("a text condition and confirming a limit as current", async ({ page }) => {
  await page.goto(`/ingredients/${ingredientId("Aqua")}/limits/legal/rinse_off`);
  await page.getByRole("radio", { name: /Warunek opisowy/ }).check();
  await expect(page.getByLabel("Warunek", { exact: true })).toBeVisible();
  await checkState(page, "text condition form");
  await page.goto(`/ingredients/${ingredientId("Aqua")}`);
  for (const name of ["prawny Leave-on", "prawny Rinse-off"]) {
    await page.getByRole("button", { name: `Akcje: limit ${name}` }).click();
    await page.getByRole("menuitem", { name: "Potwierdź aktualność" }).click();
    await expect(page.getByRole("menu")).toHaveCount(0); // the menu has closed before the next one opens
  }
  await expect(page.getByText("niezweryfikowany")).toHaveCount(0);
  await checkState(page, "limits confirmed");
  await page.getByRole("link", { name: "Słownik INCI" }).first().click();
  await page.locator('[aria-haspopup="menu"]').filter({ hasText: "Weryfikacja" }).click();
  await page.getByRole("menuitemcheckbox", { name: /Do weryfikacji/ }).click();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("table", { name: "Słownik INCI" }).locator("tbody tr")).toHaveCount(7);
  await expect(page.getByRole("link", { name: "Aqua", exact: true })).toHaveCount(0);
  await checkState(page, "to verify without Aqua");
});

test("add, rename and delete an ingredient; a used one is locked", async ({ page }) => {
  test.setTimeout(60_000); // several states, each settled, scanned and compared: about 25 s, near the default 30 s
  await page.goto("/ingredients");
  await page.getByRole("link", { name: "Dodaj składnik" }).click();
  await page.getByLabel("Nazwa INCI").fill("glycerin");
  await page.getByRole("button", { name: "Dodaj składnik" }).click();
  await expect(page.getByText("Ten składnik jest już w słowniku").first()).toBeVisible();
  await checkState(page, "name taken");
  await page.getByLabel("Nazwa INCI").fill("Bisabolol");
  await page.getByRole("button", { name: "Dodaj składnik" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Bisabolol" })).toBeVisible();
  await checkState(page, "new ingredient");
  await page.getByRole("link", { name: "Zmień nazwę" }).click();
  await page.getByLabel("Nazwa INCI").fill("alpha-Bisabolol");
  await page.getByRole("button", { name: "Zapisz nazwę" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "alpha-Bisabolol" })).toBeVisible();
  await checkState(page, "renamed ingredient");
  await page.getByRole("button", { name: "Usuń" }).click();
  await checkState(page, "delete ingredient dialog");
  await page.getByRole("button", { name: "Usuń składnik" }).click();
  await expect(page).toHaveURL(/\/ingredients$/);
  await expect(page.getByRole("table", { name: "Słownik INCI" }).locator("tbody tr")).toHaveCount(17);
  await checkState(page, "list after deletion");

  await page.goto(`/ingredients/${ingredientId("Glycerin")}`);
  await page.getByRole("button", { name: "Usuń" }).click();
  await expect(page.getByRole("alert")).toContainText("Składnik jest w składzie 2 surowców.");
  await checkState(page, "used ingredient");
});
