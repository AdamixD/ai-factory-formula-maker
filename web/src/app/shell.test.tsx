import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HttpResponse, http } from "msw";
import { describe, expect, it } from "vitest";
import { server } from "@/mocks/node";
import { renderApp } from "@/test/render";
import { formulaId, PERSON_IDS } from "@/mocks/data/ids";

const menu = () => {
  const sidebar = document.querySelector<HTMLElement>('[data-sidebar="sidebar"]');
  if (!sidebar) throw new Error("no sidebar");
  return sidebar;
};
const menuItems = () => within(menu()).getAllByRole("link").map((link) => link.textContent);

// Navigation by role, the quick switch and signing out (US-01 US2, FR-20).
describe("the product's shell", () => {
  it("shows R&D and regulatory the formulas, raw materials and the ingredient dictionary", async () => {
    for (const person of [PERSON_IDS.tomasz, PERSON_IDS.anna, PERSON_IDS.piotr, PERSON_IDS.ewa]) {
      const view = renderApp("/formulas", { as: person });
      await screen.findByRole("heading", { level: 1, name: "Receptury" });
      expect(menuItems()).toEqual(["Receptury", "Surowce", "Słownik INCI"]);
      expect(within(menu()).getByRole("link", { name: "Receptury" })).toHaveAttribute("aria-current", "page");
      view.unmount();
      window.sessionStorage.clear();
    }
  });

  it("shows marketing only the formulas and refuses the raw materials", async () => {
    renderApp("/raw-materials", { as: PERSON_IDS.julia });
    expect(await screen.findByRole("heading", { level: 1, name: "Brak dostępu" })).toBeInTheDocument();
    expect(menuItems()).toEqual(["Receptury"]);
    expect(screen.getByRole("link", { name: "Przejdź do receptur" })).toBeInTheDocument();
  });

  it("opens the ingredient dictionary of US-02 from its address", async () => {
    renderApp("/ingredients", { as: PERSON_IDS.ewa });
    expect(await screen.findByRole("heading", { level: 1, name: "Słownik INCI" })).toBeInTheDocument();
    expect(await screen.findByRole("link", { name: "Phenoxyethanol" })).toBeInTheDocument();
  });

  it("switches the person and opens the formula list when the new one may not stay", async () => {
    const user = userEvent.setup();
    renderApp("/raw-materials", { as: PERSON_IDS.ewa });
    await screen.findByRole("heading", { level: 1, name: "Surowce" });
    await user.click(screen.getByRole("button", { name: /Ewa Lis.*Regulatory/ }));
    await user.click(await screen.findByRole("menuitem", { name: "Julia Bąk – Marketing" }));
    expect(await screen.findByRole("heading", { level: 1, name: "Receptury" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Julia Bąk.*Marketing/ })).toBeInTheDocument();
  });

  it("keeps the page when the new person may see it", async () => {
    const user = userEvent.setup();
    renderApp("/ingredients", { as: PERSON_IDS.ewa });
    await screen.findByRole("heading", { level: 1, name: "Słownik INCI" });
    await user.click(screen.getByRole("button", { name: /Ewa Lis.*Regulatory/ }));
    await user.click(await screen.findByRole("menuitem", { name: "Tomasz Wróbel – Technolog" }));
    await waitFor(() => expect(screen.getByRole("button", { name: /Tomasz Wróbel.*Technolog/ })).toBeInTheDocument());
    expect(screen.getByRole("heading", { level: 1, name: "Słownik INCI" })).toBeInTheDocument();
  });

  it("signs out to the start screen", async () => {
    const user = userEvent.setup();
    renderApp("/formulas", { as: PERSON_IDS.anna });
    await screen.findByRole("heading", { level: 1, name: "Receptury" });
    await user.click(screen.getByRole("button", { name: /Anna Kowal.*Senior technolog/ }));
    await user.click(await screen.findByRole("menuitem", { name: "Wyloguj" }));
    expect(await screen.findByRole("button", { name: "Zaloguj się" })).toBeInTheDocument();
  });

  it("keeps a formula's details when the new person may see it", async () => {
    const user = userEvent.setup();
    renderApp(`/formulas/${formulaId("KN-07")}`, { as: PERSON_IDS.tomasz });
    await screen.findByRole("heading", { level: 1, name: "KN-07 Krem nawilżający 50 ml" });
    await user.click(screen.getByRole("button", { name: /Tomasz Wróbel/ }));
    await user.click(await screen.findByRole("menuitem", { name: "Julia Bąk – Marketing" }));
    await waitFor(() => expect(screen.getByRole("button", { name: /Julia Bąk/ })).toBeInTheDocument());
    const versions = await screen.findByRole("table", { name: "Wersje receptury KN-07" });
    await waitFor(() => expect(within(versions).getAllByRole("row")).toHaveLength(3)); // header, v2, v1
  });

  it("leaves a formula's details for the list when the new person may not see it", async () => {
    const user = userEvent.setup();
    renderApp(`/formulas/${formulaId("TN-03")}`, { as: PERSON_IDS.kamil });
    await screen.findByRole("heading", { level: 1, name: "TN-03 Tonik złuszczający" });
    await user.click(screen.getByRole("button", { name: /Kamil Duda/ }));
    await user.click(await screen.findByRole("menuitem", { name: "Julia Bąk – Marketing" }));
    expect(await screen.findByRole("heading", { level: 1, name: "Receptury" })).toBeInTheDocument();
  });

  it("says so when the switch fails and keeps the person", async () => {
    server.use(http.post("/api/session", () => HttpResponse.json({ message: "down" }, { status: 503 })));
    const user = userEvent.setup();
    renderApp("/formulas", { as: PERSON_IDS.ewa });
    await screen.findByRole("heading", { level: 1, name: "Receptury" });
    await user.click(screen.getByRole("button", { name: /Ewa Lis/ }));
    await user.click(await screen.findByRole("menuitem", { name: "Julia Bąk – Marketing" }));
    expect(await screen.findByText("Nie udało się przełączyć osoby. Spróbuj ponownie.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Ewa Lis/ })).toBeInTheDocument();
  });

  it("offers to load the people again when their list fails", async () => {
    let calls = 0;
    server.use(
      http.get("/api/users", () => {
        calls += 1;
        return calls === 1 ? HttpResponse.json({ message: "down" }, { status: 503 }) : undefined;
      }),
    );
    const user = userEvent.setup();
    renderApp("/formulas", { as: PERSON_IDS.ewa });
    await screen.findByRole("heading", { level: 1, name: "Receptury" });
    await user.click(screen.getByRole("button", { name: /Ewa Lis/ }));
    await user.click(await screen.findByRole("menuitem", { name: "Wczytaj ponownie" }));
    await user.click(screen.getByRole("button", { name: /Ewa Lis/ }));
    expect(await screen.findByRole("menuitem", { name: "Julia Bąk – Marketing" })).toBeInTheDocument();
  });

  it("says so when signing out fails", async () => {
    server.use(http.delete("/api/session", () => HttpResponse.json({ message: "down" }, { status: 503 })));
    const user = userEvent.setup();
    renderApp("/formulas", { as: PERSON_IDS.anna });
    await screen.findByRole("heading", { level: 1, name: "Receptury" });
    await user.click(screen.getByRole("button", { name: /Anna Kowal/ }));
    await user.click(await screen.findByRole("menuitem", { name: "Wyloguj" }));
    expect(await screen.findByText("Nie udało się wylogować. Spróbuj ponownie.")).toBeInTheDocument();
  });

  it("shows the start screen for an application address after signing out", async () => {
    const user = userEvent.setup();
    const first = renderApp("/formulas", { as: PERSON_IDS.anna });
    await screen.findByRole("heading", { level: 1, name: "Receptury" });
    await user.click(screen.getByRole("button", { name: /Anna Kowal/ }));
    await user.click(await screen.findByRole("menuitem", { name: "Wyloguj" }));
    await screen.findByRole("button", { name: "Zaloguj się" });
    first.unmount();
    renderApp(`/formulas/${formulaId("KN-07")}`);
    expect(await screen.findByRole("button", { name: "Zaloguj się" })).toBeInTheDocument();
  });

  it("speaks Polish after leaving the catalogue showcase for the product", async () => {
    const user = userEvent.setup();
    renderApp("/catalogue", { as: PERSON_IDS.tomasz });
    await screen.findByRole("heading", { level: 1, name: "UI catalogue" });
    expect(document.documentElement.lang).toBe("en");
    await user.click(within(menu()).getByRole("link", { name: "Tasks" }));
    expect(await screen.findByRole("heading", { level: 1, name: "Receptury" })).toBeInTheDocument();
    await waitFor(() => expect(document.documentElement.lang).toBe("pl"));
    expect(screen.getAllByRole("button", { name: "Pokaż lub ukryj panel boczny" }).length).toBeGreaterThan(0);
  });

  it("says the people are loading while their list is on its way", async () => {
    let answer: (() => void) | undefined;
    server.use(http.get("/api/users", () => new Promise<Response>((resolve) => (answer = () => resolve(HttpResponse.json([]))))));
    const user = userEvent.setup();
    renderApp("/formulas", { as: PERSON_IDS.ewa });
    await screen.findByRole("heading", { level: 1, name: "Receptury" });
    await user.click(screen.getByRole("button", { name: /Ewa Lis/ }));
    expect(await screen.findByRole("menuitem", { name: "Wczytywanie listy osób…" })).toHaveAttribute("aria-disabled", "true");
    await waitFor(() => expect(answer).toBeDefined());
    answer?.();
    await waitFor(() => expect(screen.queryByRole("menuitem", { name: "Wczytywanie listy osób…" })).not.toBeInTheDocument());
  });
});
