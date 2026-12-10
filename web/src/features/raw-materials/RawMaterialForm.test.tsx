import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { renderApp } from "@/test/render";
import { PERSON_IDS, rawMaterialId } from "@/mocks/data/ids";

// Adding and editing a raw material (US-02 US2; FR-30, BR-15, BR-22); no price (CR-002).

describe("RawMaterialForm", () => {
  it("refuses empty fields and has no price field", async () => {
    const user = userEvent.setup();
    renderApp("/raw-materials/new", { as: PERSON_IDS.anna });
    await user.click(await screen.findByRole("button", { name: "Dodaj surowiec" }));
    expect(await screen.findAllByText("Podaj nazwę handlową")).not.toHaveLength(0);
    expect(screen.queryByLabelText(/Cena/)).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Skład" })).toBeInTheDocument();
    expect(screen.getAllByText("Wybierz składnik ze Słownika INCI").length).toBeGreaterThan(0);
  });

  it("adds a raw material with the next code and opens it", async () => {
    const user = userEvent.setup();
    renderApp("/raw-materials/new", { as: PERSON_IDS.anna });
    await user.type(await screen.findByLabelText("Nazwa handlowa"), "Alantoina Pharma");
    await user.type(screen.getByLabelText("Funkcja"), "składnik łagodzący");
    await user.type(screen.getByLabelText("Dostawca"), "BioActiva");
    await user.click(screen.getByRole("combobox", { name: "Składnik INCI" }));
    await user.click(await screen.findByRole("option", { name: "Allantoin" }));
    await user.click(screen.getByRole("button", { name: "Dodaj surowiec" }));
    expect(await screen.findByRole("heading", { level: 1, name: "S-018 Alantoina Pharma" })).toBeInTheDocument();
    const composition = screen.getByRole("table", { name: "Skład surowca S-018" });
    expect(within(composition).getByRole("link", { name: "Allantoin" })).toBeInTheDocument();
    expect(screen.getByText("Surowiec nie jest użyty w żadnej recepturze.")).toBeInTheDocument();
  });

  it("shows the ingredient of a used raw material as text and saves a new supplier", async () => {
    const user = userEvent.setup();
    renderApp(`/raw-materials/${rawMaterialId("S-011")}/edit`, { as: PERSON_IDS.anna });
    expect(await screen.findByText(/jego składu nie można zmienić/)).toBeInTheDocument();
    expect(screen.getByText("Phenoxyethanol")).toBeInTheDocument();
    expect(screen.queryByRole("combobox", { name: "Składnik INCI" })).not.toBeInTheDocument();
    // no price field and no description about a price date (AC US2/3)
    expect(screen.queryByLabelText(/Cena/)).not.toBeInTheDocument();
    expect(screen.queryByText(/data ceny|datę ceny/i)).not.toBeInTheDocument();
    const supplier = screen.getByLabelText("Dostawca");
    await user.clear(supplier);
    await user.type(supplier, "ChemPol");
    await user.click(screen.getByRole("button", { name: "Zapisz zmiany" }));
    expect(await screen.findByRole("heading", { level: 1, name: "S-011 PHENOXETOL-P" })).toBeInTheDocument();
    expect(screen.getByText("ChemPol")).toBeInTheDocument();
    expect(screen.queryByText(/\d\s*zł|Cena|Data ceny/)).not.toBeInTheDocument();
    expect(screen.getByText(/Anna Kowal ·/)).toBeInTheDocument();
  });

  it("is not open to a technologist", async () => {
    renderApp("/raw-materials/new", { as: PERSON_IDS.tomasz });
    expect(await screen.findByRole("heading", { level: 1, name: "Brak dostępu" })).toBeInTheDocument();
  });
});
