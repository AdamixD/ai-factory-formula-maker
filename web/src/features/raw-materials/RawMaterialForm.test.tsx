import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { renderApp } from "@/test/render";

// Adding and editing a raw material (US-02 US2; FR-02, BR-15, BR-22).

describe("RawMaterialForm", () => {
  it("refuses empty fields and a price with three decimals", async () => {
    const user = userEvent.setup();
    renderApp("/raw-materials/new", { as: "u-anna-kowal" });
    await user.type(await screen.findByLabelText("Cena PLN/kg"), "1,234");
    await user.click(screen.getByRole("button", { name: "Dodaj surowiec" }));
    expect(await screen.findAllByText("Podaj nazwę handlową")).not.toHaveLength(0);
    expect(screen.getAllByText(/najwyżej 2 miejscami po przecinku/).length).toBeGreaterThan(0);
    expect(screen.getAllByText("Wybierz składnik ze Słownika INCI").length).toBeGreaterThan(0);
  });

  it("adds a raw material with the next code and opens it", async () => {
    const user = userEvent.setup();
    renderApp("/raw-materials/new", { as: "u-anna-kowal" });
    await user.type(await screen.findByLabelText("Nazwa handlowa"), "Alantoina Pharma");
    await user.type(screen.getByLabelText("Funkcja"), "składnik łagodzący");
    await user.type(screen.getByLabelText("Dostawca"), "BioActiva");
    await user.type(screen.getByLabelText("Cena PLN/kg"), "64,50");
    await user.click(screen.getByRole("combobox", { name: "Składnik INCI" }));
    await user.click(await screen.findByRole("option", { name: "Allantoin" }));
    await user.click(screen.getByRole("button", { name: "Dodaj surowiec" }));
    expect(await screen.findByRole("heading", { level: 1, name: "S-018 Alantoina Pharma" })).toBeInTheDocument();
    const composition = screen.getByRole("table", { name: "Skład surowca S-018" });
    expect(within(composition).getByRole("link", { name: "Allantoin" })).toBeInTheDocument();
    expect(screen.getByText("Surowiec nie jest użyty w żadnej recepturze.")).toBeInTheDocument();
  });

  it("shows the ingredient of a used raw material as text and saves a new price", async () => {
    const user = userEvent.setup();
    renderApp("/raw-materials/S-011/edit", { as: "u-anna-kowal" });
    expect(await screen.findByText(/jego składu nie można zmienić/)).toBeInTheDocument();
    expect(screen.getByText("Phenoxyethanol")).toBeInTheDocument();
    expect(screen.queryByRole("combobox", { name: "Składnik INCI" })).not.toBeInTheDocument();
    const price = screen.getByLabelText("Cena PLN/kg");
    await user.clear(price);
    await user.type(price, "32,40");
    await user.click(screen.getByRole("button", { name: "Zapisz zmiany" }));
    expect(await screen.findByRole("heading", { level: 1, name: "S-011 PHENOXETOL-P" })).toBeInTheDocument();
    expect(screen.getByText(/32,40\s*zł \/ kg/)).toBeInTheDocument();
    expect(screen.getByText(/Anna Kowal ·/)).toBeInTheDocument();
  });

  it("is not open to a technologist", async () => {
    renderApp("/raw-materials/new", { as: "u-tomasz-wrobel" });
    expect(await screen.findByRole("heading", { level: 1, name: "Brak dostępu" })).toBeInTheDocument();
  });
});
