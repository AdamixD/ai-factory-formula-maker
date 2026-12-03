import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { renderApp } from "@/test/render";

/** The page header with the person top right (the sidebar's footer shows the person too). */
const header = () => {
  const element = document.querySelector<HTMLElement>("header");
  if (!element) throw new Error("no header");
  return element;
};

const menu = () => {
  const sidebar = document.querySelector<HTMLElement>('[data-sidebar="sidebar"]');
  if (!sidebar) throw new Error("no sidebar");
  return sidebar;
};
const menuItems = () => within(menu()).getAllByRole("link").map((link) => link.textContent);

// Navigation by role, the quick switch and signing out (US-01 US2, FR-20).
describe("the product's shell", () => {
  it("shows R&D and regulatory the formulas, raw materials and the ingredient dictionary", async () => {
    for (const person of ["u-tomasz-wrobel", "u-anna-kowal", "u-piotr-nowicki", "u-ewa-lis"]) {
      const view = renderApp("/formulas", { as: person });
      await screen.findByRole("heading", { level: 1, name: "Receptury" });
      expect(menuItems()).toEqual(["Receptury", "Surowce", "Słownik INCI"]);
      expect(within(menu()).getByRole("link", { name: "Receptury" })).toHaveAttribute("aria-current", "page");
      view.unmount();
      window.sessionStorage.clear();
    }
  });

  it("shows marketing only the formulas and refuses the raw materials", async () => {
    renderApp("/raw-materials", { as: "u-julia-bak" });
    expect(await screen.findByRole("heading", { level: 1, name: "Brak dostępu" })).toBeInTheDocument();
    expect(menuItems()).toEqual(["Receptury"]);
    expect(screen.getByRole("link", { name: "Przejdź do receptur" })).toBeInTheDocument();
  });

  it("shows a screen of a later step as in preparation", async () => {
    renderApp("/ingredients", { as: "u-ewa-lis" });
    expect(await screen.findByRole("heading", { level: 1, name: "Słownik INCI" })).toBeInTheDocument();
    expect(screen.getByText("Ekran w przygotowaniu")).toBeInTheDocument();
  });

  it("switches the person and opens the formula list when the new one may not stay", async () => {
    const user = userEvent.setup();
    renderApp("/raw-materials", { as: "u-ewa-lis" });
    await screen.findByRole("heading", { level: 1, name: "Surowce" });
    await user.click(within(header()).getByRole("button", { name: /Ewa Lis.*Regulatory/ }));
    await user.click(await screen.findByRole("menuitem", { name: "Julia Bąk – Marketing" }));
    expect(await screen.findByRole("heading", { level: 1, name: "Receptury" })).toBeInTheDocument();
    expect(within(header()).getByRole("button", { name: /Julia Bąk.*Marketing/ })).toBeInTheDocument();
  });

  it("keeps the page when the new person may see it", async () => {
    const user = userEvent.setup();
    renderApp("/ingredients", { as: "u-ewa-lis" });
    await screen.findByRole("heading", { level: 1, name: "Słownik INCI" });
    await user.click(within(header()).getByRole("button", { name: /Ewa Lis.*Regulatory/ }));
    await user.click(await screen.findByRole("menuitem", { name: "Tomasz Wróbel – Technolog" }));
    await waitFor(() => expect(within(header()).getByRole("button", { name: /Tomasz Wróbel.*Technolog/ })).toBeInTheDocument());
    expect(screen.getByRole("heading", { level: 1, name: "Słownik INCI" })).toBeInTheDocument();
  });

  it("signs out to the start screen", async () => {
    const user = userEvent.setup();
    renderApp("/formulas", { as: "u-anna-kowal" });
    await screen.findByRole("heading", { level: 1, name: "Receptury" });
    await user.click(within(header()).getByRole("button", { name: /Anna Kowal.*Senior technolog/ }));
    await user.click(await screen.findByRole("menuitem", { name: "Wyloguj" }));
    expect(await screen.findByRole("button", { name: "Zaloguj się" })).toBeInTheDocument();
  });
});
