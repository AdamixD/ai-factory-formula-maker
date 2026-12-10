import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HttpResponse, http } from "msw";
import { describe, expect, it } from "vitest";
import { discardVersion } from "@/api/formulas";
import { signIn } from "@/api/session";
import { server } from "@/mocks/node";
import { renderApp } from "@/test/render";
import { PERSON_IDS, versionId } from "@/mocks/data/ids";

// "Nowa receptura" (US-03 US3; FR-06, BR-12) and its action on the formula list (#9 R4-2).

describe("create a formula", () => {
  it.each([
    [PERSON_IDS.tomasz, true],
    [PERSON_IDS.anna, true],
    [PERSON_IDS.piotr, false],
    [PERSON_IDS.ewa, false],
    [PERSON_IDS.julia, false],
  ])("offers 'Nowa receptura' on the list to %s: %s", async (as, offered) => {
    renderApp("/formulas", { as });
    await screen.findByRole("table", { name: "Receptury" });
    expect(screen.queryByRole("link", { name: "Nowa receptura" }) !== null).toBe(offered);
  });

  it("offers it on the empty list too", async () => {
    server.use(http.get("/v1/formulas", () => HttpResponse.json([])));
    renderApp("/formulas", { as: PERSON_IDS.kamil });
    expect(await screen.findByText("Nie ma jeszcze receptur")).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: "Nowa receptura" })).toHaveLength(2);
  });

  it("refuses an empty form, a wrong format and an existing number at the field", async () => {
    const u = userEvent.setup();
    renderApp("/formulas/new", { as: PERSON_IDS.kamil });
    const submit = await screen.findByRole("button", { name: "Utwórz recepturę" });
    await u.click(submit);
    expect(await screen.findAllByText("Podaj numer receptury")).not.toHaveLength(0);
    expect(screen.getAllByText("Podaj nazwę receptury")).not.toHaveLength(0);
    expect(screen.getAllByText("Wybierz typ produktu")).not.toHaveLength(0);
    await u.type(screen.getByLabelText("Numer receptury"), " kn-07 ");
    await u.type(screen.getByLabelText("Nazwa"), "Krem");
    await u.click(screen.getByRole("radio", { name: /leave-on/ }));
    await u.click(submit);
    expect(await screen.findAllByText("Numer KN-07 jest już zajęty – numeru odrzuconej receptury też nie można użyć ponownie. Podaj inny numer.")).not.toHaveLength(0);
  });

  it("refuses the number of a discarded formula at the field (US-09, BR-12)", async () => {
    await signIn(PERSON_IDS.kamil);
    await discardVersion(versionId("TN-03", "1A"));
    const u = userEvent.setup();
    renderApp("/formulas/new", { as: PERSON_IDS.anna });
    await u.type(await screen.findByLabelText("Numer receptury"), "TN-03");
    await u.type(screen.getByLabelText("Nazwa"), "Tonik");
    await u.click(screen.getByRole("radio", { name: /rinse-off/ }));
    await u.click(screen.getByRole("button", { name: "Utwórz recepturę" }));
    // the API says only that the number is taken (contract createFormula, formula-number-taken)
    expect(await screen.findAllByText("Numer TN-03 jest już zajęty – numeru odrzuconej receptury też nie można użyć ponownie. Podaj inny numer.")).not.toHaveLength(0);
    expect(screen.getByLabelText("Numer receptury")).toHaveAttribute("aria-invalid", "true");
  });

  it("shows the API's invalid field (422 errors[]) at its field in today's words", async () => {
    server.use(
      http.post("/v1/formulas", () =>
        HttpResponse.json(
          { type: "about:blank", title: "Unprocessable Content", status: 422, detail: "The request is not valid.", errors: [{ pointer: "/formulaName", code: "formula-name-blank", detail: "blank" }] },
          { status: 422, headers: { "Content-Type": "application/problem+json" } },
        ),
      ),
    );
    const u = userEvent.setup();
    renderApp("/formulas/new", { as: PERSON_IDS.kamil });
    await u.type(await screen.findByLabelText("Numer receptury"), "KR-16");
    await u.type(screen.getByLabelText("Nazwa"), "Krem");
    await u.click(screen.getByRole("radio", { name: /leave-on/ }));
    await u.click(screen.getByRole("button", { name: "Utwórz recepturę" }));
    expect(await screen.findAllByText("Podaj nazwę receptury")).not.toHaveLength(0);
    expect(screen.getByLabelText("Nazwa")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByLabelText("Numer receptury")).not.toHaveAttribute("aria-invalid", "true");
  });

  it("creates the formula and opens its draft v1 with empty phases A, B and C", async () => {
    const u = userEvent.setup();
    renderApp("/formulas/new", { as: PERSON_IDS.kamil });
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
    renderApp("/formulas/new", { as: PERSON_IDS.piotr });
    expect(await screen.findByText("Brak dostępu")).toBeInTheDocument();
  });
});
