import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { setRawMaterialActive } from "@/api/raw-materials";
import { signIn } from "@/api/session";
import { renderApp } from "@/test/render";

// "Skład" of a formula's page (US-03 US1, US2, US4, US5; FR-04, FR-07, FR-08, FR-09).

const user = () => userEvent.setup();

async function openKn07(as = "u-tomasz-wrobel") {
  renderApp("/formulas/KN-07", { as });
  return screen.findByRole("table", { name: "Skład receptury KN-07 v3" });
}

const total = () => screen.getByRole("status", { name: "Suma składu" });
const rowOf = (table: HTMLElement, text: string) => within(table).getAllByRole("row").find((row) => row.textContent?.includes(text));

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
  });

  it("adds a raw material found by its INCI at the end of the phase, refusing errors at the field", async () => {
    const u = user();
    const table = await openKn07();
    await u.click(screen.getByRole("button", { name: "Dodaj surowiec do fazy C" }));
    const dialog = await screen.findByRole("dialog", { name: "Dodaj surowiec do fazy C" });
    await u.click(within(dialog).getByRole("button", { name: "Dodaj surowiec" }));
    expect(within(dialog).getByText("Wybierz surowiec z listy")).toBeInTheDocument();
    await u.type(within(dialog).getByRole("searchbox"), "panth");
    await u.click(within(dialog).getByRole("radio", { name: /S-017 D-Pantenol 75 L/ }));
    await u.type(within(dialog).getByLabelText("Udział % w/w"), "0,1234");
    await u.click(within(dialog).getByRole("button", { name: "Dodaj surowiec" }));
    expect(within(dialog).getByText("Najwyżej 3 miejsca po przecinku")).toBeInTheDocument();
    await u.clear(within(dialog).getByLabelText("Udział % w/w"));
    await u.type(within(dialog).getByLabelText("Udział % w/w"), "0.5");
    await u.click(within(dialog).getByRole("button", { name: "Dodaj surowiec" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    const rows = within(table).getAllByRole("row");
    expect(rows.at(-1)).toHaveTextContent("S-017 D-Pantenol 75 L");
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
    expect(await within(dialog).findByText("Surowiec S-002 jest już w fazie A. Zmień udział w istniejącej linii.")).toBeInTheDocument();
  });

  it("moves a line within its phase and removes one with a toast", async () => {
    const u = user();
    const table = await openKn07();
    await menu(u, "Akcje: S-012 Sensiva SC 50 w fazie C", "Przesuń w górę");
    await waitFor(() => {
      const codes = within(table).getAllByRole("row").map((row) => row.textContent?.match(/S-0\d\d/)?.[0]);
      expect(codes.indexOf("S-012")).toBeLessThan(codes.indexOf("S-011"));
    });
    await u.click(screen.getByRole("button", { name: "Akcje: S-012 Sensiva SC 50 w fazie C" }));
    expect(screen.queryByRole("menuitem", { name: "Przesuń w górę" })).not.toBeInTheDocument();
    await u.click(await screen.findByRole("menuitem", { name: "Usuń" }));
    expect(await screen.findByText("Usunięto S-012 Sensiva SC 50 z fazy C")).toBeInTheDocument();
    expect(rowOf(table, "S-012")).toBeUndefined();
  });
});

describe("water q.s. (US2)", () => {
  it("marks the water line q.s., follows other changes and shows an overflow", async () => {
    const u = user();
    const table = await openKn07();
    await menu(u, "Akcje: S-001 Woda demineralizowana w fazie A", "Zmień");
    let dialog = await screen.findByRole("dialog");
    await u.click(within(dialog).getByRole("checkbox", { name: /q\.s\./ }));
    expect(within(dialog).queryByLabelText("Udział % w/w")).not.toBeInTheDocument();
    await u.click(within(dialog).getByRole("button", { name: "Zapisz linię" }));
    await waitFor(() => expect(rowOf(table, "S-001")).toHaveTextContent("q.s.72,250"));
    expect(total()).toHaveTextContent("100,000 %");

    await menu(u, "Akcje: S-006 MCT Oil w fazie B", "Zmień");
    dialog = await screen.findByRole("dialog");
    await u.clear(within(dialog).getByLabelText("Udział % w/w"));
    await u.type(within(dialog).getByLabelText("Udział % w/w"), "81");
    await u.click(within(dialog).getByRole("button", { name: "Zapisz linię" }));
    await waitFor(() => expect(total()).toHaveTextContent("Pozostałe składniki przekraczają 100 % o 0,750 %"));
    expect(rowOf(table, "S-001")).toHaveTextContent("–");
  });

  it("offers q.s. only for water and refuses a second q.s. line", async () => {
    const u = user();
    renderApp("/formulas/TN-03", { as: "u-kamil-duda" });
    await screen.findByRole("table", { name: "Skład receptury TN-03 v1" });
    await u.click(screen.getByRole("button", { name: "Dodaj surowiec do fazy C" }));
    const dialog = await screen.findByRole("dialog");
    await u.click(within(dialog).getByRole("radio", { name: /S-002 Gliceryna/ }));
    expect(within(dialog).queryByRole("checkbox")).not.toBeInTheDocument();
    await u.click(within(dialog).getByRole("radio", { name: /S-001 Woda/ }));
    await u.click(within(dialog).getByRole("checkbox", { name: /q\.s\./ }));
    await u.click(within(dialog).getByRole("button", { name: "Dodaj surowiec" }));
    expect(await within(dialog).findByText("Tylko jedna linia może być q.s. Najpierw odznacz q.s. w drugiej linii wody.")).toBeInTheDocument();
  });
});

describe("phases (US4)", () => {
  it("removes an empty phase, adds it back with its description and refuses a phase with lines", async () => {
    const u = user();
    renderApp("/formulas/TN-03", { as: "u-kamil-duda" });
    const table = await screen.findByRole("table", { name: "Skład receptury TN-03 v1" });
    expect(within(table).getByText("Faza nie ma jeszcze surowców.")).toBeInTheDocument();
    await menu(u, "Akcje: faza B", "Usuń fazę");
    await waitFor(() => expect(within(table).queryByRole("rowheader", { name: /Faza B/ })).not.toBeInTheDocument());
    await u.click(screen.getByRole("button", { name: "Dodaj fazę B" }));
    const dialog = await screen.findByRole("dialog", { name: "Opis fazy B" });
    await u.type(within(dialog).getByLabelText("Opis"), "olejowa");
    await u.click(within(dialog).getByRole("button", { name: "Zapisz opis" }));
    expect(await within(table).findByRole("rowheader", { name: /Faza B · olejowa/ })).toBeInTheDocument();
    await menu(u, "Akcje: faza A", "Usuń fazę");
    expect(await screen.findByText("Faza A ma surowce. Usunąć można tylko pustą fazę.")).toBeInTheDocument();
  });
});

describe("read-only and inactive raw materials (US5)", () => {
  it("shows another person's draft without actions and lets them choose another version", async () => {
    const u = user();
    await openKn07("u-ewa-lis");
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
    renderApp("/formulas/KN-07?version=2", { as: "u-tomasz-wrobel" });
    await screen.findByRole("table", { name: "Skład receptury KN-07 v2" });
    expect(screen.queryByRole("button", { name: /Akcje:/ })).not.toBeInTheDocument();
  });

  it("warns the author of a draft with an inactive raw material until its line is removed (FR-04)", async () => {
    await signIn("u-anna-kowal");
    await setRawMaterialActive("S-012", false);
    const u = user();
    const table = await openKn07();
    expect(rowOf(table, "S-012 Sensiva SC 50")).toHaveTextContent("Nieaktywny");
    expect(screen.getByText("Skład zawiera surowiec nieaktywny")).toBeInTheDocument();
    expect(screen.getByText(/S-012 Sensiva SC 50 – zamień na aktywny surowiec/)).toBeInTheDocument();
    await menu(u, "Akcje: S-012 Sensiva SC 50 w fazie C", "Usuń");
    await waitFor(() => expect(screen.queryByText("Skład zawiera surowiec nieaktywny")).not.toBeInTheDocument());
  });

  it("marks an inactive raw material in an approved version without the warning", async () => {
    await signIn("u-anna-kowal");
    await setRawMaterialActive("S-012", false);
    renderApp("/formulas/KN-07?version=2", { as: "u-ewa-lis" });
    const table = await screen.findByRole("table", { name: "Skład receptury KN-07 v2" });
    expect(rowOf(table, "S-012")).toHaveTextContent("Nieaktywny");
    expect(screen.queryByText("Skład zawiera surowiec nieaktywny")).not.toBeInTheDocument();
  });

  it("hides the composition from marketing", async () => {
    renderApp("/formulas/KN-07", { as: "u-julia-bak" });
    await screen.findByRole("table", { name: "Wersje receptury KN-07" });
    expect(screen.queryByRole("heading", { name: "Skład" })).not.toBeInTheDocument();
  });
});
