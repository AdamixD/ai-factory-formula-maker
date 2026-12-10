import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HttpResponse, http } from "msw";
import { describe, expect, it } from "vitest";
import { server } from "@/mocks/node";
import { renderApp } from "@/test/render";
import { sampleFormula } from "@/test/samples";
import { formulaId, PERSON_IDS } from "@/mocks/data/ids";

// "Szczegóły receptury" (US-01 US4).
describe("FormulaPage", () => {
  it("shows KN-07 with its versions newest first", async () => {
    renderApp(`/formulas/${formulaId("KN-07")}`, { as: PERSON_IDS.tomasz });
    expect(await screen.findByRole("heading", { level: 1, name: "KN-07 Krem nawilżający 50 ml" })).toBeInTheDocument();
    expect(screen.getByText("Typ produktu:")).toBeInTheDocument();
    const rows = within(screen.getByRole("table", { name: "Wersje receptury KN-07" })).getAllByRole("row").slice(1);
    // The first cell ticks a version for the comparison (US-06).
    expect(rows.map((row) => within(row).getAllByRole("cell")[1]?.textContent)).toEqual(["v3 Btyp leave-on", "v3 A · pokazanatyp leave-on", "v2typ leave-on", "v1typ leave-on"]);
    expect(rows[0]).toHaveTextContent("PrzesłanaKamil Duda");
    expect(rows[1]).toHaveTextContent("SzkicTomasz Wróbel");
    expect(rows[2]).toHaveTextContent("ZatwierdzonaTomasz Wróbel");
    expect(rows[2]).toHaveTextContent("Anna Kowal");
    expect(rows[2]).toHaveTextContent("15 cze 2026"); // created
    expect(rows[2]).toHaveTextContent("10 lip 2026"); // approved
    expect(rows[3]).toHaveTextContent("Zastąpiona");
    expect(await screen.findByRole("table", { name: "Skład receptury KN-07 v3 A" })).toBeInTheDocument();
  });

  it("marks a version approved with a deviation", async () => {
    renderApp(`/formulas/${formulaId("KR-15")}`, { as: PERSON_IDS.piotr });
    expect(await screen.findByText("Z odstępstwem")).toBeInTheDocument();
  });

  it("shows marketing only the versions that were approved", async () => {
    renderApp(`/formulas/${formulaId("KN-07")}`, { as: PERSON_IDS.julia });
    const table = await screen.findByRole("table", { name: "Wersje receptury KN-07" });
    expect(within(table).getAllByRole("row").slice(1).map((row) => within(row).getAllByRole("cell")[0]?.textContent)).toEqual(["v2 · pokazanatyp leave-on", "v1typ leave-on"]);
  });

  it("says a formula is not found when the person may not see it", async () => {
    renderApp(`/formulas/${formulaId("TN-03")}`, { as: PERSON_IDS.julia });
    expect(await screen.findByText("Nie znaleziono strony")).toBeInTheDocument();
  });

  it("keeps the header and the sections while the formula loads", async () => {
    let answer: (() => void) | undefined;
    const kn07 = sampleFormula("KN-07");
    server.use(http.get("/v1/formulas/:formulaId", () => new Promise<Response>((resolve) => (answer = () => resolve(HttpResponse.json(kn07))))));
    renderApp(`/formulas/${formulaId("KN-07")}`, { as: PERSON_IDS.tomasz });
    // the address holds the formula's id, so the header names the page until the formula arrives
    expect(await screen.findByRole("heading", { level: 1, name: "Receptura" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Wersje" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Skład" })).toBeInTheDocument();
    expect(screen.getByRole("status", { name: "Wczytywanie receptury" })).toBeInTheDocument();
    await waitFor(() => expect(answer).toBeDefined()); // the request has reached the mock
    answer?.();
    expect(await screen.findByRole("heading", { level: 1, name: "KN-07 Krem nawilżający 50 ml" })).toBeInTheDocument();
  });

  it("shows one error under the header after a failure and loads the formula on retry", async () => {
    let calls = 0;
    server.use(
      http.get("/v1/formulas/:formulaId", () => {
        calls += 1;
        return calls === 1 ? HttpResponse.json({ message: "down" }, { status: 503 }) : undefined;
      }),
    );
    const user = userEvent.setup();
    renderApp(`/formulas/${formulaId("KN-07")}`, { as: PERSON_IDS.tomasz });
    expect(await screen.findByText("Nie udało się wczytać receptury.")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "Receptura" })).toBeInTheDocument();
    expect(screen.getAllByText("Nie udało się wczytać receptury.")).toHaveLength(1);
    expect(screen.queryByRole("heading", { level: 2, name: "Wersje" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Spróbuj ponownie" }));
    expect(await screen.findByRole("heading", { level: 1, name: "KN-07 Krem nawilżający 50 ml" })).toBeInTheDocument();
  });
});
