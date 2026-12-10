import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { changeLine, createFormula, getComposition } from "@/api/formulas";
import { signIn } from "@/api/session";
import { renderApp } from "@/test/render";
import { formulaId, PERSON_IDS, versionId } from "@/mocks/data/ids";

// "Partia" of a formula's page (US-07; FR-17; specs/018-batch-scaling spec US-1); no cost since
// CR-002 (specs/024-remove-prices).

const table = (version = "KN-07 v3 A") => screen.findByRole("table", { name: `Partia receptury ${version}` });
const rowOf = (t: HTMLElement, text: string) => within(t).getAllByRole("row").find((row) => row.textContent?.includes(text));
const section = () => screen.getByRole("region", { name: "Partia" });

describe("masses (US-1)", () => {
  it("scales KN-07 v3 to 5 kg with the total, the difference and the note", async () => {
    renderApp(`/formulas/${formulaId("KN-07")}`, { as: PERSON_IDS.tomasz });
    const t = await table();
    expect(within(section()).getByLabelText("Wielkość partii")).toHaveValue("5");
    expect(rowOf(t, "S-001 Woda demineralizowana")).toHaveTextContent("72,2303611,5 g");
    expect(rowOf(t, "S-002 Gliceryna 99,5%")).toHaveTextContent("250,0 g");
    expect(rowOf(t, "S-016 Kwas cytrynowy 50%")).toHaveTextContent("2,5 g");
    expect(rowOf(t, "Suma mas")).toHaveTextContent("4999,0 g");
    expect(section()).toHaveTextContent("Różnica−1,0 g");
    expect(within(section()).getByText("Skład nie sumuje się do 100 % – masy nie dają pełnej partii")).toBeInTheDocument();
  });

  it("switches to kilograms above 10 kg, from the quick choice and from the address", async () => {
    const u = userEvent.setup();
    renderApp(`/formulas/${formulaId("KN-07")}`, { as: PERSON_IDS.tomasz });
    await table();
    await u.click(within(section()).getByRole("button", { name: "250 kg" }));
    await waitFor(async () => expect(rowOf(await table(), "S-001 Woda")).toHaveTextContent("180,575 kg"));
    expect(within(section()).getByLabelText("Wielkość partii")).toHaveValue("250");
  });

  it("opens the size of the address", async () => {
    renderApp(`/formulas/${formulaId("KN-07")}?batch=1500g`, { as: PERSON_IDS.tomasz });
    expect(rowOf(await table(), "S-001 Woda")).toHaveTextContent("1083,5 g"); // 72,23 % of 1 500 g = 1 083,45 g
  });

  it("keeps the last valid size while the field holds a problem", async () => {
    const u = userEvent.setup();
    renderApp(`/formulas/${formulaId("KN-07")}`, { as: PERSON_IDS.tomasz });
    await table();
    const field = within(section()).getByLabelText("Wielkość partii");
    await u.clear(field);
    await u.type(field, "1,5");
    await waitFor(async () => expect(rowOf(await table(), "S-001 Woda")).toHaveTextContent("1083,5 g"));
    await u.clear(field);
    await u.type(field, "0");
    expect(within(section()).getByText("Partia musi mieć co najmniej 1 g")).toBeInTheDocument();
    expect(rowOf(await table(), "S-001 Woda")).toHaveTextContent("1083,5 g");
    await u.clear(field);
    await u.type(field, "1,0005");
    expect(within(section()).getByText("Najwyżej 3 miejsca po przecinku w kg")).toBeInTheDocument();
  });

  it("falls back to 5 kg for an invalid size in the address (spec edge cases)", async () => {
    renderApp(`/formulas/${formulaId("KN-07")}?batch=0kg`, { as: PERSON_IDS.tomasz });
    expect(rowOf(await table(), "S-001 Woda")).toHaveTextContent("3611,5 g");
    expect(within(section()).getByLabelText("Wielkość partii")).toHaveValue("5");
  });

  it("falls back to 5 kg for a size that is no number", async () => {
    renderApp(`/formulas/${formulaId("KN-07")}?batch=abc`, { as: PERSON_IDS.tomasz });
    expect(rowOf(await table(), "S-001 Woda")).toHaveTextContent("3611,5 g");
  });

  it("says when a version has no lines to scale (spec edge cases)", async () => {
    await signIn(PERSON_IDS.kamil);
    const created = await createFormula({ formulaNum: "KR-16", formulaName: "Krem pod oczy", productTypeCode: "leave_on" });
    renderApp(`/formulas/${created.id}`, { as: PERSON_IDS.kamil });
    expect(await within(await screen.findByRole("region", { name: "Partia" })).findByText("Skład nie ma jeszcze surowców do przeliczenia.")).toBeInTheDocument();
  });

  it("follows a change of a line in the draft, keeping the size (AC US1/7)", async () => {
    const u = userEvent.setup();
    renderApp(`/formulas/${formulaId("KN-07")}?batch=250kg`, { as: PERSON_IDS.tomasz });
    await table();
    await u.click(screen.getByRole("button", { name: "Akcje: S-001 Woda demineralizowana w fazie A" }));
    await u.click(await screen.findByRole("menuitem", { name: "Zmień" }));
    const dialog = await screen.findByRole("dialog");
    const share = within(dialog).getByLabelText("Udział % w/w");
    await u.clear(share);
    await u.type(share, "72,25");
    await u.click(within(dialog).getByRole("button", { name: "Zapisz linię" }));
    await waitFor(async () => expect(rowOf(await table(), "Suma mas")).toHaveTextContent("250,000 kg"));
    expect(within(section()).getByLabelText("Wielkość partii")).toHaveValue("250");
    expect(within(section()).queryByText("Skład nie sumuje się do 100 % – masy nie dają pełnej partii")).not.toBeInTheDocument();
  });

  it("shows no mass for a q.s. water line when the others exceed 100 % (AC US1/5, US2/4)", async () => {
    await signIn(PERSON_IDS.kamil);
    const composition = await getComposition(versionId("TN-03", "1A"));
    const glycerin = composition.phases.flatMap((p) => p.lines).find((l) => l.rawMaterial.rawMaterialCode === "S-002");
    if (!glycerin) throw new Error("S-002");
    await changeLine(glycerin.id, { phaseLetterCode: "a", rawMaterialId: glycerin.rawMaterial.id, lineSharePct: "99", qsFlag: false });
    renderApp(`/formulas/${formulaId("TN-03")}`, { as: PERSON_IDS.kamil });
    const t = await table("TN-03 v1 A");
    expect(rowOf(t, "S-001 Woda")).toHaveTextContent(/^S-001 Woda demineralizowanaq\.s\.––$/);
    expect(within(section()).getByText(/Pozostałe składniki przekraczają 100 % o/)).toBeInTheDocument();
    expect(within(section()).getByText("Woda q.s. nie ma masy, więc masy nie dają pełnej partii.")).toBeInTheDocument();
  });

  it("is not shown to marketing", async () => {
    renderApp(`/formulas/${formulaId("KN-07")}`, { as: PERSON_IDS.julia });
    await screen.findByRole("table", { name: "Wersje receptury KN-07" });
    expect(screen.queryByRole("region", { name: "Partia" })).not.toBeInTheDocument();
  });
});

describe("no cost (CR-002)", () => {
  it("shows the raw material, % w/w and mass only, with no price, cost or price date", async () => {
    renderApp(`/formulas/${formulaId("KN-07")}`, { as: PERSON_IDS.tomasz });
    const t = await table();
    expect(within(t).getAllByRole("columnheader").map((h) => h.textContent)).toEqual(["Surowiec", "% w/w", "Masa"]);
    expect(rowOf(t, "S-005 HyaluronLow")).toHaveTextContent(/^S-005 HyaluronLow0,20010,0 g$/);
    expect(section()).not.toHaveTextContent(/zł|Koszt|Cen[ay]/);
  });
});

// "Karta receptury" in "Partia" (US-08; FR-19, BR-20; specs/037-formula-sheet-marketing-view spec FR-001).
describe("the formula sheet action (US-08)", () => {
  it("links an approved version to its sheet at the batch size of the address", async () => {
    renderApp(`/formulas/${formulaId("KN-07")}?version=${versionId("KN-07", "2")}&batch=250kg`, { as: PERSON_IDS.ewa });
    await table("KN-07 v2");
    const link = within(section()).getByRole("link", { name: "Karta receptury" });
    expect(link).toHaveAttribute("href", `/formulas/${formulaId("KN-07")}/sheet?version=${versionId("KN-07", "2")}&batch=250kg`);
    expect(within(section()).queryByText(/tylko dla zatwierdzonej wersji/)).not.toBeInTheDocument();
  });

  it("offers the sheet of a superseded version", async () => {
    renderApp(`/formulas/${formulaId("KN-07")}?version=${versionId("KN-07", "1")}`, { as: PERSON_IDS.piotr });
    await table("KN-07 v1");
    expect(within(section()).getByRole("link", { name: "Karta receptury" })).toHaveAttribute("href", `/formulas/${formulaId("KN-07")}/sheet?version=${versionId("KN-07", "1")}`);
  });

  it("says instead that a draft or submitted variant has no sheet", async () => {
    for (const key of ["3A", "3B"]) {
      const view = renderApp(`/formulas/${formulaId("KN-07")}?version=${versionId("KN-07", key)}`, { as: PERSON_IDS.anna });
      await table(`KN-07 v3 ${key.slice(-1)}`);
      expect(within(section()).getByText("Kartę receptury można przygotować tylko dla zatwierdzonej wersji.")).toBeInTheDocument();
      expect(within(section()).queryByRole("link", { name: "Karta receptury" })).not.toBeInTheDocument();
      view.unmount();
    }
  });
});
