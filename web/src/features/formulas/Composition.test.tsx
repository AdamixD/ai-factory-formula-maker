import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HttpResponse, http } from "msw";
import { describe, expect, it } from "vitest";
import { setRawMaterialStatus } from "@/api/raw-materials";
import { signIn } from "@/api/session";
import { server } from "@/mocks/node";
import { renderApp } from "@/test/render";
import { formulaId, PERSON_IDS, rawMaterialId, versionId } from "@/mocks/data/ids";

// "Skład" of a formula's page (US-03 US1, US2, US4, US5; FR-04, FR-07, FR-08, FR-09).

const user = () => userEvent.setup();

async function openKn07(as = PERSON_IDS.tomasz) {
  // Others open the latest-changed variant (v3 B, US-06), so the address names v3 A.
  renderApp(as === PERSON_IDS.tomasz ? `/formulas/${formulaId("KN-07")}` : `/formulas/${formulaId("KN-07")}?version=${versionId("KN-07", "3A")}`, { as });
  return screen.findByRole("table", { name: "Skład receptury KN-07 v3 A" });
}

const total = () => screen.getByRole("status", { name: "Suma składu" });
// Rows count even while a closing modal dialog still hides the page from accessibility queries.
const rowsOf = (table: HTMLElement) => within(table).getAllByRole("row", { hidden: true });
const rowOf = (table: HTMLElement, text: string) => rowsOf(table).find((row) => row.textContent?.includes(text));

async function menu(u: ReturnType<typeof userEvent.setup>, label: string, item: string) {
  await u.click(screen.getByRole("button", { name: label }));
  await u.click(await screen.findByRole("menuitem", { name: item }));
}

describe("composition and total (US1)", () => {
  it("shows KN-07 v3 as the sheet with 99,980 % and 0,020 % missing", async () => {
    const table = await openKn07();
    expect(within(table).getByRole("rowheader", { name: "Faza A · wodna" })).toBeInTheDocument();
    expect(within(table).getByRole("rowheader", { name: /Faza C · chłodzenia \(cool-down\)/ })).toBeInTheDocument();
    expect(rowOf(table, "S-001 Woda demineralizowana")).toHaveTextContent("72,230");
    expect(rowOf(table, "S-016 Kwas cytrynowy 50%")).toHaveTextContent("Citric Acid");
    expect(total()).toHaveTextContent("Suma99,980 %");
    expect(total()).toHaveTextContent("Brakuje 0,020 %");
    expect(screen.getByText("Zmiany zapisują się od razu.")).toBeInTheDocument();
  });

  it("saves a changed share at once and shows the total within the tolerance", async () => {
    const u = user();
    const table = await openKn07();
    await menu(u, "Akcje: S-001 Woda demineralizowana w fazie A", "Zmień");
    const dialog = await screen.findByRole("dialog", { name: "Zmień S-001 Woda demineralizowana" });
    const share = within(dialog).getByLabelText("Udział % w/w");
    await u.clear(share);
    await u.type(share, "72,25");
    await u.click(within(dialog).getByRole("button", { name: "Zapisz linię" }));
    await waitFor(() => expect(total()).toHaveTextContent("W tolerancji"));
    expect(rowOf(table, "S-001 Woda demineralizowana")).toHaveTextContent("72,250");
    expect(await screen.findByText("Zapisano S-001 Woda demineralizowana")).toBeInTheDocument();
  });

  it("adds a raw material found by its INCI at the end of the phase, refusing errors at the field", async () => {
    const u = user();
    const table = await openKn07();
    await u.click(screen.getByRole("button", { name: "Dodaj surowiec do fazy C" }));
    const dialog = await screen.findByRole("dialog", { name: "Dodaj surowiec do fazy C" });
    await u.click(within(dialog).getByRole("button", { name: "Dodaj surowiec" }));
    expect(within(dialog).getAllByText("Wybierz surowiec z listy")).toHaveLength(2);
    await waitFor(() => expect(within(dialog).getByRole("alert", { name: "Wystąpił problem" })).toHaveFocus());
    await u.type(within(dialog).getByRole("searchbox"), "panth");
    await u.click(within(dialog).getByRole("radio", { name: /S-017 D-Pantenol 75 L/ }));
    await u.type(within(dialog).getByLabelText("Udział % w/w"), "0,1234");
    await u.click(within(dialog).getByRole("button", { name: "Dodaj surowiec" }));
    expect(within(dialog).getAllByText("Najwyżej 3 miejsca po przecinku")).toHaveLength(2);
    // the summary takes the focus on the next frame; type the correction after it has
    await waitFor(() => expect(within(dialog).getByRole("alert", { name: "Wystąpił problem" })).toHaveFocus());
    await u.clear(within(dialog).getByLabelText("Udział % w/w"));
    await u.type(within(dialog).getByLabelText("Udział % w/w"), "0.5");
    await u.click(within(dialog).getByRole("button", { name: "Dodaj surowiec" }));
    await waitFor(() => expect(rowsOf(table).at(-1)).toHaveTextContent("S-017 D-Pantenol 75 L"));
    expect(await screen.findByText("Dodano S-017 D-Pantenol 75 L do fazy C")).toBeInTheDocument();
    expect(total()).toHaveTextContent("100,480 %");
    expect(total()).toHaveTextContent("Nadmiar 0,480 %");
  });

  it("refuses a raw material already in the phase with the hint to change its share (BR-24)", async () => {
    const u = user();
    await openKn07();
    await u.click(screen.getByRole("button", { name: "Dodaj surowiec do fazy A" }));
    const dialog = await screen.findByRole("dialog", { name: "Dodaj surowiec do fazy A" });
    await u.type(within(dialog).getByRole("searchbox"), "S-002");
    await u.click(within(dialog).getByRole("radio", { name: /S-002 Gliceryna/ }));
    await u.type(within(dialog).getByLabelText("Udział % w/w"), "1");
    await u.click(within(dialog).getByRole("button", { name: "Dodaj surowiec" }));
    expect(await within(dialog).findAllByText("Surowiec S-002 jest już w fazie A. Zmień udział w istniejącej linii.")).toHaveLength(2);
  });

  it("moves a line within its phase and removes one with a toast", async () => {
    const u = user();
    const table = await openKn07();
    await menu(u, "Akcje: S-012 Sensiva SC 50 w fazie C", "Przesuń w górę");
    await waitFor(() => {
      const codes = rowsOf(table).map((row) => row.textContent?.match(/S-0\d\d/)?.[0]);
      expect(codes.indexOf("S-012")).toBeLessThan(codes.indexOf("S-011"));
    });
    await u.click(screen.getByRole("button", { name: "Akcje: S-012 Sensiva SC 50 w fazie C" }));
    expect(screen.queryByRole("menuitem", { name: "Przesuń w górę" })).not.toBeInTheDocument();
    await u.click(await screen.findByRole("menuitem", { name: "Usuń" }));
    expect(await screen.findByText("Usunięto S-012 Sensiva SC 50 z fazy C")).toBeInTheDocument();
    expect(rowOf(table, "S-012")).toBeUndefined();
  });
});

describe("dialog forms (UX-FORM-02, UX-FORM-10)", () => {
  it("summarises every error under \"Wystąpił problem\", focuses the summary and each item focuses its field", async () => {
    const u = user();
    await openKn07();
    await u.click(screen.getByRole("button", { name: "Dodaj surowiec do fazy C" }));
    const dialog = await screen.findByRole("dialog", { name: "Dodaj surowiec do fazy C" });
    await u.click(within(dialog).getByRole("button", { name: "Dodaj surowiec" }));
    const summary = await within(dialog).findByRole("alert", { name: "Wystąpił problem" });
    await waitFor(() => expect(summary).toHaveFocus());
    expect(within(summary).getAllByRole("listitem").map((item) => item.textContent)).toEqual(["Wybierz surowiec z listy", "Podaj udział, np. 2,5"]);
    await u.click(within(summary).getByRole("button", { name: "Podaj udział, np. 2,5" }));
    expect(within(dialog).getByLabelText("Udział % w/w")).toHaveFocus();
    await u.click(within(summary).getByRole("button", { name: "Wybierz surowiec z listy" }));
    expect(within(dialog).getByRole("searchbox")).toHaveFocus();
  });

  it("asks before dropping typed changes and closes at once without them", async () => {
    const u = user();
    await openKn07();
    await u.click(screen.getByRole("button", { name: "Dodaj surowiec do fazy C" }));
    let dialog = await screen.findByRole("dialog", { name: "Dodaj surowiec do fazy C" });
    await u.type(within(dialog).getByLabelText("Udział % w/w"), "1");
    await u.click(within(dialog).getByRole("button", { name: "Anuluj" }));
    const question = await screen.findByRole("alertdialog", { name: "Odrzucić wpisane zmiany?" });
    await u.click(within(question).getByRole("button", { name: "Anuluj" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument());
    expect(within(dialog).getByLabelText("Udział % w/w")).toHaveValue("1");
    await u.keyboard("{Escape}");
    await u.click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Odrzuć zmiany" }));
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Dodaj surowiec do fazy C" })).not.toBeInTheDocument(), { timeout: 3000 });
    await u.click(screen.getByRole("button", { name: "Dodaj surowiec do fazy C" }));
    dialog = await screen.findByRole("dialog", { name: "Dodaj surowiec do fazy C" });
    await u.click(within(dialog).getByRole("button", { name: "Anuluj" }));
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });
});

describe("phase dialog form (UX-FORM-02, UX-FORM-10)", () => {
  it("summarises a too long description, focuses the summary and its item focuses the field", async () => {
    const u = user();
    await openKn07();
    await menu(u, "Akcje: faza C", "Zmień opis");
    const dialog = await screen.findByRole("dialog", { name: "Opis fazy C" });
    await u.clear(within(dialog).getByLabelText("Opis"));
    await u.type(within(dialog).getByLabelText("Opis"), "x".repeat(61));
    await u.click(within(dialog).getByRole("button", { name: "Zapisz opis" }));
    const summary = await within(dialog).findByRole("alert", { name: "Wystąpił problem" });
    await waitFor(() => expect(summary).toHaveFocus());
    await u.click(within(summary).getByRole("button", { name: "Najwyżej 60 znaków" }));
    expect(within(dialog).getByLabelText("Opis")).toHaveFocus();
  });

  it("asks before dropping a changed description and closes at once without a change", async () => {
    const u = user();
    await openKn07();
    await menu(u, "Akcje: faza C", "Zmień opis");
    let dialog = await screen.findByRole("dialog", { name: "Opis fazy C" });
    await u.type(within(dialog).getByLabelText("Opis"), " – zimna");
    await u.keyboard("{Escape}");
    const question = await screen.findByRole("alertdialog", { name: "Odrzucić wpisane zmiany?" });
    await u.click(within(question).getByRole("button", { name: "Odrzuć zmiany" }));
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Opis fazy C" })).not.toBeInTheDocument(), { timeout: 3000 });
    expect(within(screen.getByRole("table", { name: "Skład receptury KN-07 v3 A" })).getByRole("rowheader", { name: "Faza C · chłodzenia (cool-down)" })).toBeInTheDocument();
    await menu(u, "Akcje: faza C", "Zmień opis");
    dialog = await screen.findByRole("dialog", { name: "Opis fazy C" });
    await u.click(within(dialog).getByRole("button", { name: "Anuluj" }));
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });
});

describe("failures and moves (US1)", () => {
  it("reports a failed change by toast and leaves the composition as it was", async () => {
    server.use(http.post("/v1/formula-lines/:formulaLineId/move", () => HttpResponse.json({ message: "down" }, { status: 503 })));
    const u = user();
    const table = await openKn07();
    await menu(u, "Akcje: S-012 Sensiva SC 50 w fazie C", "Przesuń w górę");
    expect(await screen.findByText("Nie udało się zapisać zmiany")).toBeInTheDocument();
    const codes = rowsOf(table).map((row) => row.textContent?.match(/S-0\d\d/)?.[0]);
    expect(codes.indexOf("S-011")).toBeLessThan(codes.indexOf("S-012"));
    expect(total()).toHaveTextContent("99,980 %");
  });

  it("moves a line down, reports it, and offers no move down for the last line", async () => {
    const u = user();
    const table = await openKn07();
    await menu(u, "Akcje: S-014 Kompozycja Fresh Linen 22 w fazie C", "Przesuń w dół");
    expect(await screen.findByText("Przesunięto S-014 Kompozycja Fresh Linen 22 w dół")).toBeInTheDocument();
    const rows = rowsOf(table);
    expect(rows.at(-1)).toHaveTextContent("S-014");
    await u.click(screen.getByRole("button", { name: "Akcje: S-014 Kompozycja Fresh Linen 22 w fazie C" }));
    expect(await screen.findByRole("menuitem", { name: "Przesuń w górę" })).toBeInTheDocument();
    expect(screen.queryByRole("menuitem", { name: "Przesuń w dół" })).not.toBeInTheDocument();
  });

  it("does not offer an inactive raw material in the add dialog (FR-04)", async () => {
    await signIn(PERSON_IDS.anna);
    await setRawMaterialStatus(rawMaterialId("S-017"), "inactive");
    const u = user();
    await openKn07();
    await u.click(screen.getByRole("button", { name: "Dodaj surowiec do fazy C" }));
    const dialog = await screen.findByRole("dialog", { name: "Dodaj surowiec do fazy C" });
    await u.type(within(dialog).getByRole("searchbox"), "S-017");
    expect(within(dialog).queryByRole("radio", { name: /S-017/ })).not.toBeInTheDocument();
    expect(within(dialog).getByText("Żaden aktywny surowiec nie pasuje do „S-017”.")).toBeInTheDocument();
  });

  it("offers a retry when the raw material catalogue does not load", async () => {
    let calls = 0;
    server.use(
      http.get("/v1/raw-materials", () => {
        calls += 1;
        return calls === 1 ? HttpResponse.json({ message: "down" }, { status: 503 }) : undefined;
      }),
    );
    const u = user();
    await openKn07();
    await u.click(screen.getByRole("button", { name: "Dodaj surowiec do fazy C" }));
    const dialog = await screen.findByRole("dialog", { name: "Dodaj surowiec do fazy C" });
    expect(await within(dialog).findByText("Nie udało się wczytać katalogu surowców.")).toBeInTheDocument();
    await u.click(within(dialog).getByRole("button", { name: "Spróbuj ponownie" }));
    expect(await within(dialog).findByRole("radio", { name: /S-017/ })).toBeInTheDocument();
  });
});

describe("water q.s. (US2)", () => {
  it("marks the water line q.s., follows other changes and shows an overflow", async () => {
    const u = user();
    const table = await openKn07();
    await menu(u, "Akcje: S-001 Woda demineralizowana w fazie A", "Zmień");
    let dialog = await screen.findByRole("dialog", { name: "Zmień S-001 Woda demineralizowana" });
    await u.click(within(dialog).getByRole("checkbox", { name: /q\.s\./ }));
    expect(within(dialog).queryByLabelText("Udział % w/w")).not.toBeInTheDocument();
    await u.click(within(dialog).getByRole("button", { name: "Zapisz linię" }));
    await waitFor(() => expect(rowOf(table, "S-001")).toHaveTextContent("q.s.72,250"));
    expect(total()).toHaveTextContent("100,000 %");

    await menu(u, "Akcje: S-006 MCT Oil w fazie B", "Zmień");
    dialog = await screen.findByRole("dialog", { name: "Zmień S-006 MCT Oil" });
    await u.clear(within(dialog).getByLabelText("Udział % w/w"));
    await u.type(within(dialog).getByLabelText("Udział % w/w"), "81");
    await u.click(within(dialog).getByRole("button", { name: "Zapisz linię" }));
    await waitFor(() => expect(total()).toHaveTextContent("Pozostałe składniki przekraczają 100 % o 0,750 %"));
    expect(rowOf(table, "S-001")).toHaveTextContent("–");
  });

  it("unmarks q.s.: the share field takes the computed share and the share stays typed", async () => {
    const u = user();
    renderApp(`/formulas/${formulaId("TN-03")}`, { as: PERSON_IDS.kamil });
    const table = await screen.findByRole("table", { name: "Skład receptury TN-03 v1 A" });
    await menu(u, "Akcje: S-001 Woda demineralizowana w fazie A", "Zmień");
    const dialog = await screen.findByRole("dialog", { name: "Zmień S-001 Woda demineralizowana" });
    await u.click(within(dialog).getByRole("checkbox", { name: /q\.s\./ }));
    expect(within(dialog).getByLabelText("Udział % w/w")).toHaveValue("92,9");
    await u.clear(within(dialog).getByLabelText("Udział % w/w"));
    await u.type(within(dialog).getByLabelText("Udział % w/w"), "92");
    await u.click(within(dialog).getByRole("button", { name: "Zapisz linię" }));
    await waitFor(() => expect(rowOf(table, "S-001")).toHaveTextContent("92,000"));
    expect(rowOf(table, "S-001")).not.toHaveTextContent("q.s.");
    expect(total()).toHaveTextContent("Brakuje 0,900 %");
  });

  it("leaves the share empty when q.s. is unmarked while the other lines exceed 100 %", async () => {
    const u = user();
    renderApp(`/formulas/${formulaId("TN-03")}`, { as: PERSON_IDS.kamil });
    await screen.findByRole("table", { name: "Skład receptury TN-03 v1 A" });
    await menu(u, "Akcje: S-013 Kwas salicylowy w fazie A", "Zmień");
    let dialog = await screen.findByRole("dialog", { name: "Zmień S-013 Kwas salicylowy" });
    await u.clear(within(dialog).getByLabelText("Udział % w/w"));
    await u.type(within(dialog).getByLabelText("Udział % w/w"), "99");
    await u.click(within(dialog).getByRole("button", { name: "Zapisz linię" }));
    await waitFor(() => expect(total()).toHaveTextContent("Pozostałe składniki przekraczają 100 %"));
    await menu(u, "Akcje: S-001 Woda demineralizowana w fazie A", "Zmień");
    dialog = await screen.findByRole("dialog", { name: "Zmień S-001 Woda demineralizowana" });
    await u.click(within(dialog).getByRole("checkbox", { name: /q\.s\./ }));
    expect(within(dialog).getByLabelText("Udział % w/w")).toHaveValue("");
  });

  it("offers q.s. only for water and refuses a second q.s. line", async () => {
    const u = user();
    renderApp(`/formulas/${formulaId("TN-03")}`, { as: PERSON_IDS.kamil });
    await screen.findByRole("table", { name: "Skład receptury TN-03 v1 A" });
    await u.click(screen.getByRole("button", { name: "Dodaj surowiec do fazy C" }));
    const dialog = await screen.findByRole("dialog", { name: "Dodaj surowiec do fazy C" });
    await u.click(within(dialog).getByRole("radio", { name: /S-002 Gliceryna/ }));
    expect(within(dialog).queryByRole("checkbox")).not.toBeInTheDocument();
    await u.click(within(dialog).getByRole("radio", { name: /S-001 Woda/ }));
    await u.click(within(dialog).getByRole("checkbox", { name: /q\.s\./ }));
    await u.click(within(dialog).getByRole("button", { name: "Dodaj surowiec" }));
    expect(await within(dialog).findAllByText("Tylko jedna linia może być q.s. Najpierw odznacz q.s. w drugiej linii wody.")).toHaveLength(2);
  });
});

describe("phases (US4)", () => {
  it("removes an empty phase, adds it back with its description and refuses a phase with lines", async () => {
    const u = user();
    renderApp(`/formulas/${formulaId("TN-03")}`, { as: PERSON_IDS.kamil });
    const table = await screen.findByRole("table", { name: "Skład receptury TN-03 v1 A" });
    expect(within(table).getByText("Faza nie ma jeszcze surowców.")).toBeInTheDocument();
    await menu(u, "Akcje: faza B", "Usuń fazę");
    await waitFor(() => expect(within(table).queryByRole("rowheader", { name: /Faza B/ })).not.toBeInTheDocument());
    await u.click(screen.getByRole("button", { name: "Dodaj fazę B" }));
    expect(await screen.findByText("Dodano fazę B")).toBeInTheDocument();
    const dialog = await screen.findByRole("dialog", { name: "Opis fazy B" });
    await u.type(within(dialog).getByLabelText("Opis"), "olejowa");
    await u.click(within(dialog).getByRole("button", { name: "Zapisz opis" }));
    expect(await within(table).findByRole("rowheader", { name: /Faza B · olejowa/, hidden: true })).toBeInTheDocument();
    expect(await screen.findByText("Zapisano opis fazy B")).toBeInTheDocument();
    await menu(u, "Akcje: faza A", "Usuń fazę");
    expect(await screen.findByText("Faza A ma surowce. Usunąć można tylko pustą fazę.")).toBeInTheDocument();
  });
});

describe("the only phase (US4)", () => {
  it("offers no removal of the only phase", async () => {
    const u = user();
    renderApp("/formulas/new", { as: PERSON_IDS.kamil });
    await u.type(await screen.findByLabelText("Numer receptury"), "TS-1");
    await u.type(screen.getByLabelText("Nazwa"), "Test");
    await u.click(screen.getByRole("radio", { name: /leave-on/ }));
    await u.click(screen.getByRole("button", { name: "Utwórz recepturę" }));
    await screen.findByRole("table", { name: "Skład receptury TS-1 v1 A" });
    for (const letter of ["B", "C"]) {
      await menu(u, `Akcje: faza ${letter}`, "Usuń fazę");
      await waitFor(() => expect(screen.queryByRole("button", { name: `Akcje: faza ${letter}` })).not.toBeInTheDocument());
    }
    await u.click(screen.getByRole("button", { name: "Akcje: faza A" }));
    expect(await screen.findByRole("menuitem", { name: "Zmień opis" })).toBeInTheDocument();
    expect(screen.queryByRole("menuitem", { name: "Usuń fazę" })).not.toBeInTheDocument();
  });
});

describe("read-only and inactive raw materials (US5)", () => {
  it("shows another technologist's draft without actions to a senior technologist", async () => {
    await openKn07(PERSON_IDS.anna);
    expect(screen.queryByRole("button", { name: /Akcje:/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Dodaj surowiec/ })).not.toBeInTheDocument();
    expect(screen.getByText("Wersję roboczą zmienia tylko jej autor (Tomasz Wróbel).")).toBeInTheDocument();
  });

  it("shows another person's draft without actions and lets them choose another version", async () => {
    const u = user();
    await openKn07(PERSON_IDS.ewa);
    expect(screen.queryByRole("button", { name: /Dodaj surowiec/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Akcje:/ })).not.toBeInTheDocument();
    expect(screen.getByText("Wersję roboczą zmienia tylko jej autor (Tomasz Wróbel).")).toBeInTheDocument();
    await u.click(screen.getByLabelText("Wersja"));
    await u.click(await screen.findByRole("option", { name: /v2 · Zatwierdzona/ }));
    const v2 = await screen.findByRole("table", { name: "Skład receptury KN-07 v2" });
    expect(rowOf(v2, "S-011")).toHaveTextContent("0,800");
    expect(rowOf(v2, "S-001")).toHaveTextContent("q.s.72,350");
    expect(screen.getByText("Ta wersja jest tylko do odczytu.")).toBeInTheDocument();
  });

  it("shows the author's approved version read-only", async () => {
    renderApp(`/formulas/${formulaId("KN-07")}?version=${versionId("KN-07", "2")}`, { as: PERSON_IDS.tomasz });
    await screen.findByRole("table", { name: "Skład receptury KN-07 v2" });
    expect(screen.queryByRole("button", { name: /Akcje:/ })).not.toBeInTheDocument();
  });

  it("warns the author of a draft with an inactive raw material until its line is removed (FR-04)", async () => {
    await signIn(PERSON_IDS.anna);
    await setRawMaterialStatus(rawMaterialId("S-012"), "inactive");
    const u = user();
    const table = await openKn07();
    expect(rowOf(table, "S-012 Sensiva SC 50")).toHaveTextContent("Nieaktywny");
    expect(screen.getByText("Skład zawiera surowiec nieaktywny")).toBeInTheDocument();
    expect(screen.getByText(/S-012 Sensiva SC 50 – zamień na aktywny surowiec/)).toBeInTheDocument();
    await menu(u, "Akcje: S-012 Sensiva SC 50 w fazie C", "Usuń");
    await waitFor(() => expect(screen.queryByText("Skład zawiera surowiec nieaktywny")).not.toBeInTheDocument());
  });

  it("marks an inactive raw material in an approved version without the warning", async () => {
    await signIn(PERSON_IDS.anna);
    await setRawMaterialStatus(rawMaterialId("S-012"), "inactive");
    renderApp(`/formulas/${formulaId("KN-07")}?version=${versionId("KN-07", "2")}`, { as: PERSON_IDS.ewa });
    const table = await screen.findByRole("table", { name: "Skład receptury KN-07 v2" });
    expect(rowOf(table, "S-012")).toHaveTextContent("Nieaktywny");
    expect(screen.queryByText("Skład zawiera surowiec nieaktywny")).not.toBeInTheDocument();
  });

  it("hides the composition from marketing", async () => {
    renderApp(`/formulas/${formulaId("KN-07")}`, { as: PERSON_IDS.julia });
    await screen.findByRole("table", { name: "Wersje receptury KN-07" });
    expect(screen.queryByRole("heading", { name: "Skład" })).not.toBeInTheDocument();
  });
});
