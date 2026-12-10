import { screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderApp } from "@/test/render";
import { PERSON_IDS } from "@/mocks/data/ids";

const rowOf = (table: HTMLElement, number: string) => {
  const row = within(table).getByRole("link", { name: number }).closest("tr");
  if (!row) throw new Error(`no row for ${number}`);
  return row;
};

async function loadedTable() {
  const table = await screen.findByRole("table", { name: "Receptury" });
  await waitFor(() => expect(within(table).getAllByRole("link").length).toBeGreaterThan(0));
  return table;
}

// The formula list (US-01 US1, US3; FR-05, FR-31, FR-37).
describe("FormulasPage", () => {
  it("shows a technologist all eight formulas with the version in force and in progress", async () => {
    renderApp("/formulas", { as: PERSON_IDS.tomasz });
    const table = await loadedTable();
    await waitFor(() => expect(within(table).getAllByRole("row")).toHaveLength(9)); // header and eight rows, the skeleton gone
    for (const header of ["Numer", "Nazwa", "Typ produktu", "Wersja obowiązująca", "W toku", "Autor", "Ostatnia zmiana"]) {
      expect(within(table).getByRole("columnheader", { name: new RegExp(header) })).toBeInTheDocument();
    }
    const kn07 = rowOf(table, "KN-07");
    expect(kn07).toHaveTextContent("v2Zatwierdzona");
    expect(kn07).toHaveTextContent("v3: 2 wariantyPrzesłana");
    expect(kn07).toHaveTextContent("Kamil Duda, Tomasz Wróbel");
    expect(rowOf(table, "TN-03")).toHaveTextContent("–v1 ASzkic");
    expect(rowOf(table, "ŻM-04")).toHaveTextContent("v2 APrzesłana");
    expect(rowOf(table, "BL-05")).toHaveTextContent("Niezgodna z aktualnym limitem");
    expect(within(table).getAllByRole("link").map((link) => link.textContent)).toEqual([
      "BL-05", "KN-07", "KR-15", "ML-09", "SR-11", "SZ-02", "TN-03", "ŻM-04",
    ]);
  });

  it("shows marketing only the seven approved formulas, without the work in progress and authors", async () => {
    renderApp("/formulas", { as: PERSON_IDS.julia });
    const table = await loadedTable();
    await waitFor(() => expect(within(table).getAllByRole("row")).toHaveLength(8));
    expect(within(table).queryByRole("link", { name: "TN-03" })).not.toBeInTheDocument();
    expect(within(table).queryByRole("columnheader", { name: /W toku/ })).not.toBeInTheDocument();
    expect(within(table).queryByRole("columnheader", { name: /Autor/ })).not.toBeInTheDocument();
    expect(within(table).getByRole("columnheader", { name: /Data zatwierdzenia/ })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^W toku/ })).not.toBeInTheDocument();
    expect(rowOf(table, "BL-05")).toHaveTextContent("Niezgodna z aktualnym limitem");
  });

  it("restores the search and the filters from the address", async () => {
    renderApp('/formulas?work=%5B%22submitted%22%5D', { as: PERSON_IDS.anna });
    const table = await loadedTable();
    expect(within(table).getAllByRole("link").map((link) => link.textContent)).toEqual(["KN-07", "ŻM-04"]);
  });

  it("filters by the compliance flag", async () => {
    renderApp('/formulas?current=%5B%22not-compliant%22%5D', { as: PERSON_IDS.ewa });
    const table = await loadedTable();
    expect(within(table).getAllByRole("link").map((link) => link.textContent)).toEqual(["BL-05"]);
  });

  it("searches by part of the number", async () => {
    renderApp("/formulas?q=kn", { as: PERSON_IDS.ewa });
    const table = await loadedTable();
    expect(within(table).getAllByRole("link").map((link) => link.textContent)).toEqual(["KN-07"]);
  });

  it("searches by part of the name, ignoring case", async () => {
    renderApp("/formulas?q=SZAMPON", { as: PERSON_IDS.ewa });
    const table = await loadedTable();
    await waitFor(() => expect(within(table).getAllByRole("link").map((link) => link.textContent)).toEqual(["SZ-02"]));
  });

  it.each([
    ["productType", "rinse-off", ["ML-09", "SZ-02", "ŻM-04"]],
    ["work", "draft", ["KN-07", "ML-09", "TN-03"]],
    ["work", "none", ["BL-05", "KR-15", "SR-11", "SZ-02"]],
    ["current", "compliant", ["KN-07", "KR-15", "ML-09", "SR-11", "SZ-02", "ŻM-04"]],
    ["current", "none", ["TN-03"]],
  ])("filters %s by %s", async (filter, value, expected) => {
    renderApp(`/formulas?${filter}=${encodeURIComponent(JSON.stringify([value]))}`, { as: PERSON_IDS.anna });
    const table = await loadedTable();
    await waitFor(() => expect(within(table).getAllByRole("link").map((link) => link.textContent)).toEqual(expected));
  });
});
