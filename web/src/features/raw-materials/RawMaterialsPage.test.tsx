import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { renderApp } from "@/test/render";
import { PERSON_IDS, rawMaterialId } from "@/mocks/data/ids";

// The raw material catalogue (US-02 US1, US2; FR-02, FR-04, FR-20).

async function loadedTable() {
  const table = await screen.findByRole("table", { name: "Surowce" });
  await waitFor(() => expect(within(table).getAllByRole("link").length).toBeGreaterThan(0));
  return table;
}

const codes = (table: HTMLElement) => within(table).getAllByRole("link").map((link) => link.textContent);

describe("RawMaterialsPage", () => {
  it("lists the active raw materials by code with their data", async () => {
    renderApp("/raw-materials", { as: PERSON_IDS.tomasz });
    const table = await loadedTable();
    await waitFor(() => expect(codes(table)).toHaveLength(17));
    for (const header of ["Kod", "Nazwa handlowa / funkcja", "INCI", "Dostawca", "Stan"]) {
      expect(within(table).getByRole("columnheader", { name: new RegExp(header) })).toBeInTheDocument();
    }
    // no price and no price date (FR-30, CR-002)
    expect(within(table).queryByRole("columnheader", { name: /Cena|Data ceny/ })).not.toBeInTheDocument();
    const s003 = within(table).getByRole("link", { name: "S-003" }).closest("tr");
    expect(s003).toHaveTextContent("Glycerine Pharma");
    expect(s003).toHaveTextContent("humektant");
    expect(s003).toHaveTextContent("Glycerin");
    expect(s003).toHaveTextContent("Nordchem GmbH");
    expect(s003).not.toHaveTextContent(/zł/);
    expect(screen.getByText(/^Katalog surowców handlowych ze składem INCI\./)).toBeInTheDocument();
    expect(screen.queryByText(/ceną|cena|ceny|cenę|PLN/i)).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Dodaj surowiec" })).not.toBeInTheDocument();
  });

  it("finds raw materials by name or INCI", async () => {
    renderApp("/raw-materials?q=glycerin", { as: PERSON_IDS.tomasz });
    const table = await loadedTable();
    await waitFor(() => expect(codes(table)).toEqual(["S-002", "S-003", "S-012"]));
  });

  it("finds raw materials by part of the code", async () => {
    renderApp("/raw-materials?q=S-01", { as: PERSON_IDS.tomasz });
    const table = await loadedTable();
    await waitFor(() => expect(codes(table)).toEqual(["S-010", "S-011", "S-012", "S-013", "S-014", "S-015", "S-016", "S-017"]));
  });

  it("inactivates a raw material, hides it from the default list and activates it again", async () => {
    const user = userEvent.setup();
    renderApp(`/raw-materials/${rawMaterialId("S-012")}`, { as: PERSON_IDS.anna });
    await user.click(await screen.findByRole("button", { name: "Oznacz jako nieaktywny" }));
    const dialog = await screen.findByRole("alertdialog");
    expect(dialog).toHaveTextContent("w 4 recepturach");
    await user.click(within(dialog).getByRole("button", { name: "Oznacz jako nieaktywny" }));
    expect(await screen.findByRole("button", { name: "Aktywuj" })).toBeInTheDocument();

    await user.click(screen.getAllByRole("link", { name: "Surowce" })[0] as HTMLElement);
    const table = await loadedTable();
    await waitFor(() => expect(codes(table)).toHaveLength(16));
    expect(within(table).queryByRole("link", { name: "S-012" })).not.toBeInTheDocument();
    await user.click(screen.getAllByRole("button", { name: "Stan" }).find((b) => b.getAttribute("aria-haspopup") === "menu" && !b.closest("th")) as HTMLElement);
    await user.click(await screen.findByRole("menuitemcheckbox", { name: /Nieaktywny/ }));
    await waitFor(() => expect(codes(table)).toEqual(["S-012"]));

    await user.click(within(table).getByRole("link", { name: "S-012" }));
    await user.click(await screen.findByRole("button", { name: "Aktywuj" }));
    await user.click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Aktywuj" }));
    expect(await screen.findByRole("button", { name: "Oznacz jako nieaktywny" })).toBeInTheDocument();
    expect(screen.getByText("Aktywny")).toBeInTheDocument();
  });

  it("shows the formulas that use a raw material and refuses to delete it with the reason", async () => {
    const user = userEvent.setup();
    renderApp(`/raw-materials/${rawMaterialId("S-003")}`, { as: PERSON_IDS.anna });
    const usage = await screen.findByRole("table", { name: "Receptury z surowcem S-003" });
    expect(within(usage).getByRole("link", { name: "BL-05" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Usuń" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Surowiec jest użyty w 1 recepturze. Zamiast usuwać, oznacz go jako nieaktywny.");
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });

  it("clears the refusal once the senior technologist follows its advice", async () => {
    const user = userEvent.setup();
    renderApp(`/raw-materials/${rawMaterialId("S-003")}`, { as: PERSON_IDS.anna });
    await user.click(await screen.findByRole("button", { name: "Usuń" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Nie można usunąć surowca S-003");
    await user.click(screen.getByRole("button", { name: "Oznacz jako nieaktywny" }));
    await user.click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Oznacz jako nieaktywny" }));
    expect(await screen.findByRole("button", { name: "Aktywuj" })).toBeInTheDocument();
    expect(screen.queryByText("Nie można usunąć surowca S-003")).not.toBeInTheDocument();
  });

  it("gives viewers no change actions", async () => {
    renderApp(`/raw-materials/${rawMaterialId("S-017")}`, { as: PERSON_IDS.piotr });
    expect(await screen.findByRole("heading", { level: 1, name: "S-017 D-Pantenol 75 L" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Edytuj" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Usuń" })).not.toBeInTheDocument();
  });

  it("refuses the catalogue to marketing", async () => {
    renderApp("/raw-materials", { as: PERSON_IDS.julia });
    expect(await screen.findByRole("heading", { level: 1, name: "Brak dostępu" })).toBeInTheDocument();
  });
});
