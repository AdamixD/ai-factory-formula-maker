import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HttpResponse, http } from "msw";
import { afterEach, describe, expect, it, vi } from "vitest";
import { server } from "@/mocks/node";
import { renderApp } from "@/test/render";
import { formulaId, PERSON_IDS, versionId } from "@/mocks/data/ids";

// "Karta receptury" (US-08; FR-19; BR-17, BR-20; specs/037-formula-sheet-marketing-view spec
// US-1, US-2).

const sheet = () => screen.findByRole("article", { name: "KN-07 Krem nawilżający 50 ml" });
const rowOf = (t: HTMLElement, text: string) => within(t).getAllByRole("row").find((row) => row.textContent?.includes(text));

afterEach(() => vi.restoreAllMocks());

describe("the sheet of an approved version (US-1)", () => {
  it("shows KN-07 v2 at 250 kg: header, INCI lines with shares and masses, totals, approval and signature", async () => {
    renderApp(`/formulas/${formulaId("KN-07")}/sheet?version=${versionId("KN-07", "2")}&batch=250kg`, { as: PERSON_IDS.anna });
    const article = await sheet();
    expect(within(article).getByText("Wersja").nextSibling).toHaveTextContent("v2");
    expect(within(article).getByText("Typ produktu").nextSibling).toHaveTextContent("Leave-on");
    expect(within(article).getByText("Wielkość partii").nextSibling).toHaveTextContent("250,000 kg");
    const table = within(article).getByRole("table", { name: "Skład KN-07 v2 dla partii 250,000 kg" });
    expect(within(table).getAllByRole("rowheader").map((h) => h.textContent)).toEqual([
      "Faza A · wodna",
      "Faza B · olejowa",
      "Faza C · chłodzenia (cool-down)",
      "Suma",
    ]);
    expect(rowOf(table, "Aqua")).toHaveTextContent("q.s.72,350180,875 kg");
    expect(rowOf(table, "Glycerin")).toHaveTextContent("5,00012,500 kg");
    expect(rowOf(table, "Suma")).toHaveTextContent("100,000250,000 kg");
    expect(article).toHaveTextContent("Zatwierdzenie: Anna Kowal, 10 lip 2026");
    expect(article).toHaveTextContent("Podpis:");
    expect(article).not.toHaveTextContent("S-001");
    expect(article).not.toHaveTextContent("Woda demineralizowana");
    expect(article).not.toHaveTextContent("Wersja nieobowiązująca");
    expect(screen.getByText("Podgląd. W wersji docelowej plik PDF przygotuje serwis raportów.")).toBeInTheDocument();
    // in the product's shell on screen; the print copy sits outside the application (research R1)
    expect(document.querySelector('[data-sidebar="sidebar"]')).not.toBeNull();
    await waitFor(() => expect(document.title).toBe("Karta receptury · formula-maker"));
    const print = document.body.querySelector(":scope > article[aria-hidden]");
    expect(print).toHaveTextContent("Zatwierdzenie: Anna Kowal, 10 lip 2026");
    expect(print).not.toHaveTextContent("Podgląd");
  });

  it("opens the version in force at 5 kg without a version or size in the address", async () => {
    renderApp(`/formulas/${formulaId("KN-07")}/sheet`, { as: PERSON_IDS.ewa });
    const article = await sheet();
    expect(within(article).getByText("Wersja").nextSibling).toHaveTextContent("v2");
    expect(within(article).getByText("Wielkość partii").nextSibling).toHaveTextContent("5000,0 g");
  });

  it("follows a batch size change at once", async () => {
    const u = userEvent.setup();
    renderApp(`/formulas/${formulaId("KN-07")}/sheet?version=${versionId("KN-07", "2")}`, { as: PERSON_IDS.anna });
    await sheet();
    const field = screen.getByLabelText("Wielkość partii");
    await u.clear(field);
    await u.type(field, "1,5");
    await waitFor(async () => expect(rowOf(await sheet(), "Aqua")).toHaveTextContent("1085,3 g"));
    await u.clear(field);
    await u.type(field, "0");
    expect(screen.getByText("Partia musi mieć co najmniej 1 g")).toBeInTheDocument();
    expect(rowOf(await sheet(), "Aqua")).toHaveTextContent("1085,3 g");
  });

  it("prints with the browser, only the sheet, in the light mode", async () => {
    const u = userEvent.setup();
    const print = vi.spyOn(window, "print").mockImplementation(() => undefined);
    renderApp(`/formulas/${formulaId("KN-07")}/sheet?version=${versionId("KN-07", "2")}`, { as: PERSON_IDS.anna });
    await sheet();
    await u.click(screen.getByRole("button", { name: "Drukuj" }));
    expect(print).toHaveBeenCalledOnce();
    document.documentElement.classList.add("dark");
    window.dispatchEvent(new Event("beforeprint"));
    expect(document.documentElement).not.toHaveClass("dark");
    window.dispatchEvent(new Event("afterprint"));
    expect(document.documentElement).toHaveClass("dark");
    document.documentElement.classList.remove("dark");
  });

  it("shows an error with a retry when the composition cannot be loaded (spec Edge Cases)", async () => {
    const u = userEvent.setup();
    server.use(http.get("/v1/formula-versions/:formulaVersionId/formula-sheet", () => HttpResponse.json({ message: "down" }, { status: 503 })));
    renderApp(`/formulas/${formulaId("KN-07")}/sheet?version=${versionId("KN-07", "2")}`, { as: PERSON_IDS.anna });
    expect(await screen.findByText("Nie udało się wczytać karty receptury.")).toBeInTheDocument();
    expect(screen.queryByRole("article")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Drukuj" })).not.toBeInTheDocument();
    server.resetHandlers();
    await u.click(screen.getByRole("button", { name: /Spróbuj ponownie/ }));
    expect(await sheet()).toHaveTextContent("Zatwierdzenie: Anna Kowal, 10 lip 2026");
  });

  it("hides the application in print only while the sheet page is open", async () => {
    const u = userEvent.setup();
    const root = document.createElement("div");
    root.id = "root";
    document.body.append(root);
    renderApp(`/formulas/${formulaId("KN-07")}/sheet?version=${versionId("KN-07", "2")}`, { as: PERSON_IDS.anna });
    await sheet();
    expect(root).toHaveClass("print:hidden");
    await u.click(screen.getByRole("link", { name: "Wróć do receptury" }));
    await screen.findByRole("region", { name: "Partia" });
    expect(root).not.toHaveClass("print:hidden");
    expect(document.body.querySelector(":scope > article[aria-hidden]")).toBeNull();
    root.remove();
  });

  it("lists the accepted deviation of KR-15 v1", async () => {
    renderApp(`/formulas/${formulaId("KR-15")}/sheet`, { as: PERSON_IDS.anna });
    const article = await screen.findByRole("article", { name: "KR-15 Krem na noc" });
    expect(article).toHaveTextContent("Zaakceptowane odstępstwo: Phenoxyethanol 0,950 % (dr Piotr Nowicki, 18 wrz 2026)");
  });
});

describe("no sheet for anything but an approved version (US-2)", () => {
  it("says on the sheet of a superseded version that it is no longer in force", async () => {
    renderApp(`/formulas/${formulaId("KN-07")}/sheet?version=${versionId("KN-07", "1")}`, { as: PERSON_IDS.anna });
    expect(await sheet()).toHaveTextContent("Wersja nieobowiązująca – zastąpiona przez v2 10 lip 2026");
  });

  it("takes the version in force when the address names none", async () => {
    renderApp(`/formulas/${formulaId("KN-07")}/sheet`, { as: PERSON_IDS.anna });
    expect(within(await sheet()).getByText("Wersja").nextSibling).toHaveTextContent("v2");
  });

  it("refuses a draft, an unknown version and a formula without an approved version", async () => {
    const paths = [
      `/formulas/${formulaId("KN-07")}/sheet?version=${versionId("KN-07", "3A")}`,
      `/formulas/${formulaId("KN-07")}/sheet?version=00000003-0000-4000-8000-999999999999`,
      `/formulas/${formulaId("TN-03")}/sheet`,
    ];
    for (const path of paths) {
      const view = renderApp(path, { as: PERSON_IDS.tomasz });
      expect(await screen.findByText("Kartę receptury można przygotować tylko dla zatwierdzonej wersji")).toBeInTheDocument();
      expect(screen.queryByRole("article")).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Drukuj" })).not.toBeInTheDocument();
      expect(screen.getAllByRole("link", { name: "Wróć do receptury" })[0]).toHaveAttribute("href", path.replace(/\/sheet.*/, ""));
      view.unmount();
    }
  });

  it("shows not found for an unknown formula", async () => {
    renderApp("/formulas/00000002-0000-4000-8000-999999999999/sheet", { as: PERSON_IDS.anna });
    expect(await screen.findByText("Nie znaleziono strony")).toBeInTheDocument();
  });

  it("is not available to marketing", async () => {
    renderApp(`/formulas/${formulaId("KN-07")}/sheet?version=${versionId("KN-07", "2")}`, { as: PERSON_IDS.julia });
    expect(await screen.findByText("Ten ekran jest niedostępny dla Twojej roli")).toBeInTheDocument();
  });
});
