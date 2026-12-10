import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { listFormulas } from "@/api/formulas";
import { setLimit } from "@/api/ingredients";
import { signIn } from "@/api/session";
import { renderApp } from "@/test/render";
import { formulaId, ingredientId, PERSON_IDS, versionId } from "@/mocks/data/ids";

// The limit check, the product type of a version and the compliance flag on the formula page
// (US-04; FR-10, FR-25, FR-27, FR-29; specs/017-limit-check spec US-1…US-3).

const limits = () => screen.findByRole("table", { name: "Limity składników" });
const rowsOf = (table: HTMLElement) => within(table).getAllByRole("row", { hidden: true }).slice(1);
const rowOf = (table: HTMLElement, text: string) => rowsOf(table).find((row) => row.textContent?.includes(text));
const composition = (name: string) => screen.findByRole("table", { name });

async function changeShare(u: ReturnType<typeof userEvent.setup>, code: string, phase: string, value: string) {
  await u.click(screen.getByRole("button", { name: new RegExp(`^Akcje: ${code} .* w fazie ${phase}$`) }));
  await u.click(await screen.findByRole("menuitem", { name: "Zmień" }));
  // a dialog closed a moment ago may still be leaving the page; the new one is the last
  const dialog = (await screen.findAllByRole("dialog", { name: new RegExp(`^Zmień ${code} `) })).at(-1) as HTMLElement;
  const share = within(dialog).getByLabelText("Udział % w/w");
  await u.clear(share);
  await u.type(share, value);
  const saved = screen.queryAllByText(new RegExp(`^Zapisano ${code} `)).length;
  await u.click(within(dialog).getByRole("button", { name: "Zapisz linię" }));
  await waitFor(() => expect(screen.queryAllByText(new RegExp(`^Zapisano ${code} `)).length).toBeGreaterThan(saved));
}

describe("limit check (US-1)", () => {
  it("shows KN-07 v3's ingredients with the internal excess of Phenoxyethanol first and its line marked", async () => {
    renderApp(`/formulas/${formulaId("KN-07")}`, { as: PERSON_IDS.tomasz });
    const table = await limits();
    const rows = rowsOf(table);
    expect(rows[0]).toHaveTextContent("Phenoxyethanol0,9000,800 % wewnętrznyPrzekroczony limit wewnętrzny o 0,100 %zatwierdzenie tylko z odstępstwem");
    expect(rows.slice(1, 4).map((r) => within(r).getAllByRole("cell")[0]?.textContent)).toEqual(["Parfum", "Ethylhexylglycerin", "Citric Acid"]);
    expect(rowOf(table, "Ethylhexylglycerin")).toHaveTextContent("Brak danychdo potwierdzenia przez zatwierdzającego");
    expect(rowOf(table, "Parfum")).toHaveTextContent("wg IFRA prawny");
    expect(rowOf(table, "Citric Acid")).toHaveTextContent("q.s. do pH 5,0–5,5do potwierdzenia przez zatwierdzającego");
    expect(rowOf(table, "Glycerin")).toHaveTextContent("5,00015,000 % wewnętrznyW limicie");
    expect(rowOf(table, "Aqua")).toHaveTextContent("72,230–Bez ograniczeń");
    const lines = await composition("Skład receptury KN-07 v3 A");
    expect(rowOf(lines, "S-011 PHENOXETOL-P")).toHaveTextContent("Przekroczony limit wewnętrzny");
    expect(rowOf(lines, "S-012 Sensiva SC 50")).not.toHaveTextContent("Przekroczony");
  });

  it("follows every change of a share: equal to the limit is within, above the legal one is legal", async () => {
    const u = userEvent.setup();
    renderApp(`/formulas/${formulaId("KN-07")}`, { as: PERSON_IDS.tomasz });
    await limits();
    await changeShare(u, "S-011", "C", "0,8");
    await waitFor(async () => expect(rowOf(await limits(), "Phenoxyethanol")).toHaveTextContent("0,800 % wewnętrznyW limicie"));
    expect(rowOf(await composition("Skład receptury KN-07 v3 A"), "S-011 PHENOXETOL-P")).not.toHaveTextContent("Przekroczony");
    await changeShare(u, "S-011", "C", "1,2");
    await waitFor(async () =>
      expect(rowOf(await limits(), "Phenoxyethanol")).toHaveTextContent("1,000 % prawnyPrzekroczony limit prawny o 0,200 %zatwierdzenie niemożliwe"),
    );
    expect(rowOf(await composition("Skład receptury KN-07 v3 A"), "S-011 PHENOXETOL-P")).toHaveTextContent("Przekroczony limit prawny");
  });

  it("sums one ingredient from two raw materials", async () => {
    renderApp(`/formulas/${formulaId("BL-05")}`, { as: PERSON_IDS.ewa });
    expect(rowOf(await limits(), "Glycerin")).toHaveTextContent("Glycerin5,000");
  });

  it("keeps the hints of a submitted version", async () => {
    renderApp(`/formulas/${formulaId("ŻM-04")}`, { as: PERSON_IDS.ewa });
    await composition("Skład receptury ŻM-04 v2 A");
    expect(rowOf(await limits(), "Citric Acid")).toHaveTextContent("do potwierdzenia przez zatwierdzającego");
  });
});

describe("product type of a version (US-2)", () => {
  it("lets the author of a draft change it after a confirmation and rechecks at once", async () => {
    const u = userEvent.setup();
    renderApp(`/formulas/${formulaId("KN-07")}`, { as: PERSON_IDS.tomasz });
    await limits();
    await u.click(screen.getByRole("button", { name: "Zmień typ produktu" }));
    let dialog = await screen.findByRole("alertdialog", { name: "Zmienić typ produktu v3 A na rinse-off?" });
    expect(dialog).toHaveTextContent("Wersja v3 A zmieni typ z leave-on na rinse-off.");
    await u.click(within(dialog).getByRole("button", { name: "Anuluj" }));
    expect(screen.getByText("Typ produktu:").parentElement).toHaveTextContent("leave-on");
    await u.click(screen.getByRole("button", { name: "Zmień typ produktu" }));
    dialog = await screen.findByRole("alertdialog");
    await u.click(within(dialog).getByRole("button", { name: "Zmień typ produktu" }));
    await waitFor(async () => expect(rowOf(await limits(), "Phenoxyethanol")).toHaveTextContent("1,000 % prawnyW limicie"));
    expect(screen.getByText("Typ produktu:").parentElement).toHaveTextContent("rinse-off");
    const versions = screen.getByRole("table", { name: "Wersje receptury KN-07" });
    expect(within(versions).getAllByRole("row")[2]).toHaveTextContent("v3 A · pokazanatyp rinse-off"); // after v3 B
    expect((await listFormulas()).find((f) => f.formulaNum === "KN-07")?.productTypeCode).toBe("leave_on");
  });

  it("is read-only for other people", async () => {
    renderApp(`/formulas/${formulaId("KN-07")}`, { as: PERSON_IDS.anna });
    await limits();
    expect(screen.getByText("Typ produktu:")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Zmień typ produktu" })).not.toBeInTheDocument();
  });

  it("is read-only for a version that is not a draft", async () => {
    renderApp(`/formulas/${formulaId("KN-07")}?version=${versionId("KN-07", "2")}`, { as: PERSON_IDS.tomasz });
    await composition("Skład receptury KN-07 v2");
    expect(screen.queryByRole("button", { name: "Zmień typ produktu" })).not.toBeInTheDocument();
  });
});

describe("compliance flag (US-3)", () => {
  it("explains BL-05's flag at its approved version and marks the row", async () => {
    renderApp(`/formulas/${formulaId("BL-05")}`, { as: PERSON_IDS.ewa });
    const table = await limits();
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Xanthan Gum 1,800 % – zatwierdzono przy limicie 2,000 %, aktualny limit wewnętrzny 1,500 %",
    );
    expect(screen.getByRole("alert")).toHaveTextContent("poprawka to nowa wersja receptury");
    expect(rowOf(table, "Xanthan Gum")).toHaveTextContent("Przekroczony limit wewnętrzny o 0,300 %Niezgodny z aktualnym limitem");
    expect(rowOf(table, "Xanthan Gum")).not.toHaveTextContent("zatwierdzenie");
    // the line's mark is red like the alert and the row (review R1-5)
    const mark = within(rowOf(await composition("Skład receptury BL-05 v1"), "S-015 Keltrol CG") as HTMLElement).getByText("Przekroczony limit wewnętrzny");
    expect(mark.closest("[data-slot=badge]")?.querySelector("span[aria-hidden]")?.className).toContain("bg-destructive");
  });

  it("shows KR-15's deviation without a flag", async () => {
    renderApp(`/formulas/${formulaId("KR-15")}`, { as: PERSON_IDS.piotr });
    expect(rowOf(await limits(), "Phenoxyethanol")).toHaveTextContent("Przekroczony limit wewnętrzny o 0,150 %zatwierdzono z odstępstwem");
    expect(screen.queryByText("Niezgodna z aktualnym limitem")).not.toBeInTheDocument();
  });

  it("shows a superseded version without a flag", async () => {
    renderApp(`/formulas/${formulaId("KN-07")}?version=${versionId("KN-07", "1")}`, { as: PERSON_IDS.piotr });
    await composition("Skład receptury KN-07 v1");
    expect(rowOf(await limits(), "Phenoxyethanol")).toHaveTextContent("Przekroczony limit wewnętrzny o 0,100 %");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("drops the flag when the limit goes back up", async () => {
    await signIn(PERSON_IDS.ewa);
    expect((await listFormulas()).find((f) => f.formulaNum === "BL-05")?.current?.notCompliantFlag).toBe(true);
    await setLimit(ingredientId("Xanthan Gum"), "internal", "leave_on", { limitFormCode: "number", maxSharePct: "2", conditionDesc: null, sourceDesc: "PR-RD-04 pkt 5.1", verificationDate: "2026-12-01" });
    expect((await listFormulas()).find((f) => f.formulaNum === "BL-05")?.current?.notCompliantFlag).toBe(false);
    renderApp(`/formulas/${formulaId("BL-05")}`, { as: PERSON_IDS.ewa });
    expect(rowOf(await limits(), "Xanthan Gum")).toHaveTextContent("W limicie");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("shows marketing neither the composition nor the message", async () => {
    renderApp(`/formulas/${formulaId("BL-05")}`, { as: PERSON_IDS.julia });
    expect(await screen.findByRole("table", { name: "Wersje receptury BL-05" })).toHaveTextContent("Niezgodna z aktualnym limitem");
    expect(screen.queryByRole("table", { name: "Limity składników" })).not.toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
