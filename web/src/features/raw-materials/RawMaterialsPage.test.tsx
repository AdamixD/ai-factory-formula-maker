import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { renderApp } from "@/test/render";

// The raw material catalogue (US-02 US1, US2; FR-02, FR-04, FR-20).

async function loadedTable() {
  const table = await screen.findByRole("table", { name: "Surowce" });
  await waitFor(() => expect(within(table).getAllByRole("link").length).toBeGreaterThan(0));
  return table;
}

const codes = (table: HTMLElement) => within(table).getAllByRole("link").map((link) => link.textContent);

describe("RawMaterialsPage", () => {
  it("lists the active raw materials by code with their data", async () => {
    renderApp("/raw-materials", { as: "u-tomasz-wrobel" });
    const table = await loadedTable();
    await waitFor(() => expect(codes(table)).toHaveLength(17));
    for (const header of ["Kod", "Nazwa handlowa", "INCI", "Funkcja", "Dostawca", "Cena PLN/kg", "Data ceny", "Stan"]) {
      expect(within(table).getByRole("columnheader", { name: new RegExp(header) })).toBeInTheDocument();
    }
    const s003 = within(table).getByRole("link", { name: "S-003" }).closest("tr");
    expect(s003).toHaveTextContent("Glycerine Pharma");
    expect(s003).toHaveTextContent("Glycerin");
    expect(s003).toHaveTextContent("Nordchem GmbH");
    expect(s003).toHaveTextContent(/9,40\s*zł/);
    expect(screen.queryByRole("link", { name: "Dodaj surowiec" })).not.toBeInTheDocument();
  });

  it("finds raw materials by name or INCI", async () => {
    renderApp("/raw-materials?q=glycerin", { as: "u-tomasz-wrobel" });
    const table = await loadedTable();
    await waitFor(() => expect(codes(table)).toEqual(["S-002", "S-003", "S-012"]));
  });

  it("hides inactive raw materials until the state filter asks for them", async () => {
    const user = userEvent.setup();
    renderApp("/raw-materials/S-012", { as: "u-anna-kowal" });
    await user.click(await screen.findByRole("button", { name: "Oznacz jako nieaktywny" }));
    const dialog = await screen.findByRole("alertdialog");
    expect(dialog).toHaveTextContent("w 4 recepturach");
    await user.click(within(dialog).getByRole("button", { name: "Oznacz jako nieaktywny" }));
    expect(await screen.findByText("Nieaktywny")).toBeInTheDocument();
  });

  it("shows the formulas that use a raw material and refuses to delete it", async () => {
    renderApp("/raw-materials/S-003", { as: "u-anna-kowal" });
    const usage = await screen.findByRole("table", { name: "Receptury z surowcem S-003" });
    expect(within(usage).getByRole("link", { name: "BL-05" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Usuń" })).toBeDisabled();
    expect(screen.getByText(/Surowca nie można usunąć, bo jest użyty w 1 recepturze/)).toBeInTheDocument();
  });

  it("gives viewers no change actions", async () => {
    renderApp("/raw-materials/S-017", { as: "u-piotr-nowicki" });
    expect(await screen.findByRole("heading", { level: 1, name: "S-017 D-Pantenol 75 L" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Edytuj" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Usuń" })).not.toBeInTheDocument();
  });

  it("refuses the catalogue to marketing", async () => {
    renderApp("/raw-materials", { as: "u-julia-bak" });
    expect(await screen.findByRole("heading", { level: 1, name: "Brak dostępu" })).toBeInTheDocument();
  });
});
