import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HttpResponse, http } from "msw";
import { describe, expect, it } from "vitest";
import { listFormulas } from "@/api/formulas";
import { getIngredient, listIngredients } from "@/api/ingredients";
import { server } from "@/mocks/node";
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
    // US-04 (spec US-4): the approved formulas the lower limit makes not compliant
    expect(dialog).toHaveTextContent("Niezgodne z aktualnym limitem będą: KN-07 v2 i KR-15 v1.");
    await user.click(within(dialog).getByRole("button", { name: "Obniż limit" }));
    await screen.findByRole("heading", { level: 1, name: "Phenoxyethanol" });
    expect(limitRow("Phenoxyethanol", 1)).toHaveTextContent("0,700 %");
    // the formulas the confirmation named now carry the flag on the list (AC US4/4)
    const flagged = (await listFormulas()).filter((f) => f.current?.notCompliant).map((f) => f.number);
    expect(flagged.sort()).toEqual(["BL-05", "KN-07", "KR-15"]);
  });

  it("names an already flagged formula, says when none is affected and when the formulas cannot be read (US-04)", async () => {
    const user = userEvent.setup();
    renderApp("/ingredients/xanthan-gum/limits/internal/leave-on", { as: "u-ewa-lis" });
    const value = await screen.findByLabelText("Maksymalne stężenie (% w/w)");
    await user.clear(value);
    await user.type(value, "1,4");
    await user.click(screen.getByRole("button", { name: "Zapisz limit" }));
    let dialog = await screen.findByRole("alertdialog");
    expect(dialog).toHaveTextContent("Niezgodne z aktualnym limitem będą: BL-05 v1.");
    await user.click(within(dialog).getByRole("button", { name: "Anuluj" }));
    await user.clear(value);
    await user.type(value, "1,0");
    await user.click(screen.getByRole("button", { name: "Zapisz limit" }));
    dialog = await screen.findByRole("alertdialog");
    expect(dialog).toHaveTextContent("Niezgodne z aktualnym limitem będą: BL-05 v1.");
    await user.click(within(dialog).getByRole("button", { name: "Anuluj" }));
    server.use(http.post("/api/ingredients/:id/limits/:kind/:productType/impact", () => HttpResponse.json({}, { status: 500 })));
    await user.click(screen.getByRole("button", { name: "Zapisz limit" }));
    dialog = await screen.findByRole("alertdialog");
    expect(dialog).toHaveTextContent("Nie udało się sprawdzić, których zatwierdzonych receptur dotyczy zmiana");
  });

  it("says when a lower limit makes no approved formula not compliant (US-04)", async () => {
    const user = userEvent.setup();
    renderApp("/ingredients/glycerin/limits/internal/leave-on", { as: "u-ewa-lis" });
    const value = await screen.findByLabelText("Maksymalne stężenie (% w/w)");
    await user.clear(value);
    await user.type(value, "10");
    await user.click(screen.getByRole("button", { name: "Zapisz limit" }));
    expect(await screen.findByRole("alertdialog")).toHaveTextContent("Żadna zatwierdzona receptura nie stanie się niezgodna z aktualnym limitem.");
  });

  it("keeps the limit when the lowering is cancelled", async () => {
    const user = userEvent.setup();
    renderApp("/ingredients/phenoxyethanol/limits/internal/leave-on", { as: "u-ewa-lis" });
    const value = await screen.findByLabelText("Maksymalne stężenie (% w/w)");
    await user.clear(value);
    await user.type(value, "0,7");
    await user.click(screen.getByRole("button", { name: "Zapisz limit" }));
    await user.click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Anuluj" }));
    expect((await screen.findAllByText("Limit nie został zapisany.")).length).toBeGreaterThan(0);
    const ingredient = await getIngredient("phenoxyethanol");
    expect(ingredient?.limits.find((l) => l.kind === "internal" && l.productType === "leave-on")?.form).toEqual({ type: "number", value: 0.8 });
  });

  it("removes a limit with \"Brak danych\" without asking for a source", async () => {
    const user = userEvent.setup();
    renderApp("/ingredients/glycerin/limits/internal/rinse-off", { as: "u-ewa-lis" });
    await user.click(await screen.findByRole("radio", { name: /Brak danych/ }));
    expect(screen.queryByLabelText("Źródło")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Zapisz limit" }));
    await screen.findByRole("heading", { level: 1, name: "Glycerin" });
    expect(limitRow("Glycerin", 3)).toHaveTextContent("Rinse-offWewnętrzny––");
    // with neither a legal nor an internal limit, rinse-off is now "brak danych"
    expect(screen.getAllByText("brak danych")).toHaveLength(1);
  });

  it("confirms a limit as current without changing it", async () => {
    const user = userEvent.setup();
    renderApp("/ingredients/aqua", { as: "u-ewa-lis" });
    expect(await screen.findAllByText("niezweryfikowany")).toHaveLength(2);
    for (const name of ["prawny Leave-on", "prawny Rinse-off"]) {
      await user.click(screen.getByRole("button", { name: `Akcje: limit ${name}` }));
      await user.click(await screen.findByRole("menuitem", { name: "Potwierdź aktualność" }));
    }
    await waitFor(() => expect(screen.queryByText("niezweryfikowany")).not.toBeInTheDocument());
    expect(limitRow("Aqua", 0)).toHaveTextContent("bez ograniczeńdecyzja PO 2026-12-03");
    // Aqua leaves "Do weryfikacji" once both its limits have a date
    expect((await listIngredients()).find((i) => i.inci === "Aqua")?.toVerify).toBe(false);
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

  it("refuses to rename or delete an ingredient a raw material consists of, with the reason", async () => {
    const user = userEvent.setup();
    renderApp("/ingredients/glycerin", { as: "u-ewa-lis" });
    await user.click(await screen.findByRole("button", { name: "Zmień nazwę" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Nie można zmienić nazwy składnika");
    await user.click(screen.getByRole("button", { name: "Usuń" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Nie można usunąć składnikaSkładnik jest w składzie 2 surowców.");
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();

    // the refusal goes away once regulatory does something else on the page
    await user.click(screen.getByRole("button", { name: "Akcje: limit wewnętrzny Leave-on" }));
    await user.click(await screen.findByRole("menuitem", { name: "Potwierdź aktualność" }));
    await waitFor(() => expect(screen.queryByText("Nie można usunąć składnika")).not.toBeInTheDocument());
  });
});
