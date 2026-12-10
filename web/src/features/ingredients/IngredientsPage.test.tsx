import { screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderApp } from "@/test/render";
import { ingredientId, PERSON_IDS } from "@/mocks/data/ids";

// The ingredient dictionary (US-02 US3; FR-28, BR-05; research.md R5).

async function loadedTable() {
  const table = await screen.findByRole("table", { name: "Słownik INCI" });
  await waitFor(() => expect(within(table).getAllByRole("link").length).toBeGreaterThan(0));
  return table;
}

const rowOf = (table: HTMLElement, inci: string) => {
  const row = within(table).getByRole("link", { name: inci }).closest("tr");
  if (!row) throw new Error(`no row for ${inci}`);
  return row;
};

describe("IngredientsPage", () => {
  it("shows the effective limit per product type with its kind", async () => {
    renderApp("/ingredients", { as: PERSON_IDS.tomasz });
    const table = await loadedTable();
    const cells = (inci: string) => within(rowOf(table, inci)).getAllByRole("cell").map((cell) => cell.textContent);
    expect(cells("Phenoxyethanol").slice(1, 3)).toEqual(["0,800 %wewn.", "1,000 %prawny"]);
    expect(cells("Niacinamide").slice(1, 3)).toEqual(["5,000 %wewn.", "5,000 %wewn."]);
    expect(cells("Parfum").slice(1, 3)).toEqual(["wg IFRA prawny", "wg IFRA prawny"]);
    expect(cells("Citric Acid").slice(1, 3)).toEqual(["q.s. do pH 5,0–5,5 wewn.", "q.s. wewn."]);
    expect(cells("Aqua").slice(1, 3)).toEqual(["bez ograniczeń", "bez ograniczeń"]);
    expect(cells("Ethylhexylglycerin").slice(1, 3)).toEqual(["brak danych", "brak danych"]);
    expect(rowOf(table, "Aqua")).toHaveTextContent("Do weryfikacji");
    expect(cells("Glycerin").at(-1)).toBe("2");
    expect(screen.queryByRole("link", { name: "Dodaj składnik" })).not.toBeInTheDocument();
  });

  it("lists what waits for regulatory", async () => {
    renderApp('/ingredients?verify=%5B%22to-verify%22%5D', { as: PERSON_IDS.ewa });
    const table = await loadedTable();
    await waitFor(() =>
      expect(within(table).getAllByRole("link").map((link) => link.textContent)).toEqual([
        "Allantoin",
        "Aqua",
        "Butyrospermum Parkii Butter",
        "Caprylic/Capric Triglyceride",
        "Cetearyl Alcohol",
        "Ethylhexylglycerin",
        "Glyceryl Stearate",
        "Panthenol",
      ]),
    );
    expect(screen.getByRole("link", { name: "Dodaj składnik" })).toBeInTheDocument();
  });

  it("shows the four limits of an ingredient and its raw materials", async () => {
    renderApp(`/ingredients/${ingredientId("Salicylic Acid")}`, { as: PERSON_IDS.piotr });
    const limits = await screen.findByRole("table", { name: "Limity składnika Salicylic Acid" });
    const rows = within(limits).getAllByRole("row").slice(1);
    expect(rows).toHaveLength(4);
    expect(rows[0]).toHaveTextContent("Leave-onPrawny2,000 %CosIng – zał. III");
    expect(rows[3]).toHaveTextContent("Rinse-offWewnętrzny3,000 %PR-RD-04 pkt 5.1");
    expect(screen.getByRole("link", { name: "S-013" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Edytuj limit/ })).not.toBeInTheDocument();
  });
});
