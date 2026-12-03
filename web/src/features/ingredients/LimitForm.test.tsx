import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { renderApp } from "@/test/render";

// Regulatory keeps the limits and the dictionary (US-02 US4; FR-28, BR-21, BR-23).

const limitRow = (inci: string, index: number) => within(screen.getByRole("table", { name: `Limity składnika ${inci}` })).getAllByRole("row")[index + 1];

describe("LimitForm", () => {
  it("records a missing limit as a number with its source", async () => {
    const user = userEvent.setup();
    renderApp("/ingredients/ethylhexylglycerin/limits/internal/leave-on", { as: "u-ewa-lis" });
    const value = await screen.findByLabelText("Maksymalne stężenie (% w/w)");
    await user.type(value, "0,3");
    await user.type(screen.getByLabelText("Źródło"), "PR-RD-04 pkt 5.1");
    await user.click(screen.getByRole("button", { name: "Zapisz limit" }));
    await screen.findByRole("heading", { level: 1, name: "Ethylhexylglycerin" });
    expect(limitRow("Ethylhexylglycerin", 1)).toHaveTextContent("0,300 %PR-RD-04 pkt 5.1");
  });

  it("refuses a value with four decimals, no source and a date in the future", async () => {
    const user = userEvent.setup();
    renderApp("/ingredients/ethylhexylglycerin/limits/internal/leave-on", { as: "u-ewa-lis" });
    await user.type(await screen.findByLabelText("Maksymalne stężenie (% w/w)"), "0,0005");
    const date = screen.getByLabelText("Data weryfikacji");
    await user.clear(date);
    await user.type(date, "2999-01-01");
    await user.click(screen.getByRole("button", { name: "Zapisz limit" }));
    expect((await screen.findAllByText(/do 3 miejsc po przecinku/)).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Podaj źródło limitu/).length).toBeGreaterThan(0);
    expect(screen.getAllByText("Data weryfikacji nie może być z przyszłości").length).toBeGreaterThan(0);
  });

  it("asks before lowering a limit and saves it only on yes", async () => {
    const user = userEvent.setup();
    renderApp("/ingredients/phenoxyethanol/limits/internal/leave-on", { as: "u-ewa-lis" });
    const value = await screen.findByLabelText("Maksymalne stężenie (% w/w)");
    await user.clear(value);
    await user.type(value, "0,7");
    await user.click(screen.getByRole("button", { name: "Zapisz limit" }));
    const dialog = await screen.findByRole("alertdialog");
    expect(dialog).toHaveTextContent("z 0,800 % na 0,700 %");
    await user.click(within(dialog).getByRole("button", { name: "Obniż limit" }));
    await screen.findByRole("heading", { level: 1, name: "Phenoxyethanol" });
    expect(limitRow("Phenoxyethanol", 1)).toHaveTextContent("0,700 %");
  });

  it("confirms a limit as current without changing it", async () => {
    const user = userEvent.setup();
    renderApp("/ingredients/aqua", { as: "u-ewa-lis" });
    expect(await screen.findAllByText("niezweryfikowany")).toHaveLength(2);
    await user.click(screen.getByRole("button", { name: "Potwierdź aktualność: limit prawny Leave-on" }));
    expect(await screen.findAllByText("niezweryfikowany")).toHaveLength(1);
    expect(limitRow("Aqua", 0)).toHaveTextContent("bez ograniczeńdecyzja PO 2026-12-03");
  });

  it("adds an ingredient with missing limits and refuses an existing name", async () => {
    const user = userEvent.setup();
    renderApp("/ingredients/new", { as: "u-ewa-lis" });
    await user.type(await screen.findByLabelText("Nazwa INCI"), "glycerin");
    await user.click(screen.getByRole("button", { name: "Dodaj składnik" }));
    expect((await screen.findAllByText("Ten składnik jest już w słowniku")).length).toBeGreaterThan(0);
    await user.clear(screen.getByLabelText("Nazwa INCI"));
    await user.type(screen.getByLabelText("Nazwa INCI"), "Bisabolol");
    await user.click(screen.getByRole("button", { name: "Dodaj składnik" }));
    expect(await screen.findByRole("heading", { level: 1, name: "Bisabolol" })).toBeInTheDocument();
    expect(screen.getAllByText("brak danych").length).toBeGreaterThan(0);
  });

  it("refuses to rename or delete an ingredient a raw material consists of", async () => {
    renderApp("/ingredients/glycerin", { as: "u-ewa-lis" });
    expect(await screen.findByText(/jest w składzie 2 surowców/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Usuń" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Zmień nazwę" })).toBeDisabled();
  });
});
