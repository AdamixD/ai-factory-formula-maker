import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderApp } from "@/test/render";

// "Szczegóły receptury" (US-01 US4).
describe("FormulaPage", () => {
  it("shows KN-07 with its versions newest first", async () => {
    renderApp("/formulas/KN-07", { as: "u-tomasz-wrobel" });
    expect(await screen.findByRole("heading", { level: 1, name: "KN-07 Krem nawilżający 50 ml" })).toBeInTheDocument();
    expect(screen.getByText("Szczegóły receptury · typ produktu: leave-on")).toBeInTheDocument();
    const rows = within(screen.getByRole("table", { name: "Wersje receptury KN-07" })).getAllByRole("row").slice(1);
    expect(rows.map((row) => within(row).getAllByRole("cell")[0]?.textContent)).toEqual(["v3", "v2", "v1"]);
    expect(rows[0]).toHaveTextContent("Szkic");
    expect(rows[1]).toHaveTextContent("ZatwierdzonaTomasz Wróbel");
    expect(rows[1]).toHaveTextContent("Anna Kowal");
    expect(rows[1]).toHaveTextContent("15 cze 2026"); // created
    expect(rows[1]).toHaveTextContent("10 lip 2026"); // approved
    expect(rows[2]).toHaveTextContent("Zastąpiona");
    expect(screen.getByText("Ekran w przygotowaniu")).toBeInTheDocument();
  });

  it("marks a version approved with a deviation", async () => {
    renderApp("/formulas/KR-15", { as: "u-piotr-nowicki" });
    expect(await screen.findByText("Z odstępstwem")).toBeInTheDocument();
  });

  it("shows marketing only the versions that were approved", async () => {
    renderApp("/formulas/KN-07", { as: "u-julia-bak" });
    const table = await screen.findByRole("table", { name: "Wersje receptury KN-07" });
    expect(within(table).getAllByRole("row").slice(1).map((row) => within(row).getAllByRole("cell")[0]?.textContent)).toEqual(["v2", "v1"]);
  });

  it("says a formula is not found when the person may not see it", async () => {
    renderApp("/formulas/TN-03", { as: "u-julia-bak" });
    expect(await screen.findByText("Nie znaleziono strony")).toBeInTheDocument();
  });
});
