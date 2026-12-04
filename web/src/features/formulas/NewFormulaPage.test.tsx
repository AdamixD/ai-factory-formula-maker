import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HttpResponse, http } from "msw";
import { describe, expect, it } from "vitest";
import { discardVersion } from "@/api/formulas";
import { signIn } from "@/api/session";
import { today } from "@/domain/change";
import { server } from "@/mocks/node";
import { renderApp } from "@/test/render";

// "Nowa receptura" (US-03 US3; FR-06, BR-12) and its action on the formula list (#9 R4-2).

describe("create a formula", () => {
  it.each([
    ["u-tomasz-wrobel", true],
    ["u-anna-kowal", true],
    ["u-piotr-nowicki", false],
    ["u-ewa-lis", false],
    ["u-julia-bak", false],
  ])("offers 'Nowa receptura' on the list to %s: %s", async (as, offered) => {
    renderApp("/formulas", { as });
    await screen.findByRole("table", { name: "Receptury" });
    expect(screen.queryByRole("link", { name: "Nowa receptura" }) !== null).toBe(offered);
  });

  it("offers it on the empty list too", async () => {
    server.use(http.get("/api/formulas", () => HttpResponse.json([])));
    renderApp("/formulas", { as: "u-kamil-duda" });
    expect(await screen.findByText("Nie ma jeszcze receptur")).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: "Nowa receptura" })).toHaveLength(2);
  });

  it("refuses an empty form, a wrong format and an existing number at the field", async () => {
    const u = userEvent.setup();
    renderApp("/formulas/new", { as: "u-kamil-duda" });
    const submit = await screen.findByRole("button", { name: "Utwórz recepturę" });
    await u.click(submit);
    expect(await screen.findAllByText("Podaj numer receptury")).not.toHaveLength(0);
    expect(screen.getAllByText("Podaj nazwę receptury")).not.toHaveLength(0);
    expect(screen.getAllByText("Wybierz typ produktu")).not.toHaveLength(0);
    await u.type(screen.getByLabelText("Numer receptury"), " kn-07 ");
    await u.type(screen.getByLabelText("Nazwa"), "Krem");
    await u.click(screen.getByRole("radio", { name: /leave-on/ }));
    await u.click(submit);
    expect(await screen.findAllByText("Receptura KN-07 już istnieje. Podaj inny numer.")).not.toHaveLength(0);
  });

  it("refuses the number of a discarded formula at the field (US-09, BR-12)", async () => {
    await signIn("u-kamil-duda");
    await discardVersion("TN-03", "1A", "draft", "u-kamil-duda");
    const u = userEvent.setup();
    renderApp("/formulas/new", { as: "u-anna-kowal" });
    await u.type(await screen.findByLabelText("Numer receptury"), "TN-03");
    await u.type(screen.getByLabelText("Nazwa"), "Tonik");
    await u.click(screen.getByRole("radio", { name: /rinse-off/ }));
    await u.click(screen.getByRole("button", { name: "Utwórz recepturę" }));
    const date = new Intl.DateTimeFormat("pl", { dateStyle: "medium" }).format(new Date(`${today()}T00:00:00`));
    expect(await screen.findAllByText(`Numer TN-03 należał do receptury odrzuconej ${date} (odrzucenie: Kamil Duda). Podaj inny numer.`)).not.toHaveLength(0);
    expect(screen.getByLabelText("Numer receptury")).toHaveAttribute("aria-invalid", "true");
  });

  it("creates the formula and opens its draft v1 with empty phases A, B and C", async () => {
    const u = userEvent.setup();
    renderApp("/formulas/new", { as: "u-kamil-duda" });
    await u.type(await screen.findByLabelText("Numer receptury"), "kr-16");
    await u.type(screen.getByLabelText("Nazwa"), "Krem pod oczy");
    await u.click(screen.getByRole("radio", { name: /leave-on/ }));
    await u.click(screen.getByRole("button", { name: "Utwórz recepturę" }));
    expect(await screen.findByRole("heading", { level: 1, name: "KR-16 Krem pod oczy" })).toBeInTheDocument();
    const table = await screen.findByRole("table", { name: "Skład receptury KR-16 v1 A" });
    expect(within(table).getAllByText("Faza nie ma jeszcze surowców.")).toHaveLength(3);
    await waitFor(() => expect(screen.getByRole("status", { name: "Suma składu" })).toHaveTextContent("Brakuje 100,000 %"));
  });

  it("shows no access to the form for the head of R&D", async () => {
    renderApp("/formulas/new", { as: "u-piotr-nowicki" });
    expect(await screen.findByText("Brak dostępu")).toBeInTheDocument();
  });
});
