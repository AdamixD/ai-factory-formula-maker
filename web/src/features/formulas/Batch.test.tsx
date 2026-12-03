import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { getRawMaterial, updateRawMaterial } from "@/api/raw-materials";
import { changeLine, createFormula, getComposition } from "@/api/formulas";
import { signIn } from "@/api/session";
import { renderApp } from "@/test/render";

// "Partia" of a formula's page (US-07; FR-17, FR-18; specs/018-batch-scaling spec US-1, US-2).

const table = (version = "KN-07 v3") => screen.findByRole("table", { name: `Partia receptury ${version}` });
const rowOf = (t: HTMLElement, text: string) => within(t).getAllByRole("row").find((row) => row.textContent?.includes(text));
const section = () => screen.getByRole("region", { name: "Partia" });

describe("masses (US-1)", () => {
  it("scales KN-07 v3 to 5 kg with the total, the difference and the note", async () => {
    renderApp("/formulas/KN-07", { as: "u-tomasz-wrobel" });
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
    renderApp("/formulas/KN-07", { as: "u-tomasz-wrobel" });
    await table();
    await u.click(within(section()).getByRole("button", { name: "250 kg" }));
    await waitFor(async () => expect(rowOf(await table(), "S-001 Woda")).toHaveTextContent("180,575 kg"));
    expect(within(section()).getByLabelText("Wielkość partii")).toHaveValue("250");
  });

  it("opens the size of the address", async () => {
    renderApp("/formulas/KN-07?batch=1500g", { as: "u-tomasz-wrobel" });
    expect(rowOf(await table(), "S-001 Woda")).toHaveTextContent("1083,5 g"); // 72,23 % of 1 500 g = 1 083,45 g
  });

  it("keeps the last valid size while the field holds a problem", async () => {
    const u = userEvent.setup();
    renderApp("/formulas/KN-07", { as: "u-tomasz-wrobel" });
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
    renderApp("/formulas/KN-07?batch=0kg", { as: "u-tomasz-wrobel" });
    expect(rowOf(await table(), "S-001 Woda")).toHaveTextContent("3611,5 g");
    expect(within(section()).getByLabelText("Wielkość partii")).toHaveValue("5");
  });

  it("falls back to 5 kg for a size that is no number", async () => {
    renderApp("/formulas/KN-07?batch=abc", { as: "u-tomasz-wrobel" });
    expect(rowOf(await table(), "S-001 Woda")).toHaveTextContent("3611,5 g");
  });

  it("says when a version has no lines to scale (spec edge cases)", async () => {
    await signIn("u-kamil-duda");
    await createFormula({ number: "KR-16", name: "Krem pod oczy", productType: "leave-on" });
    renderApp("/formulas/KR-16", { as: "u-kamil-duda" });
    expect(await within(await screen.findByRole("region", { name: "Partia" })).findByText("Skład nie ma jeszcze surowców do przeliczenia.")).toBeInTheDocument();
  });

  it("follows a change of a line in the draft, keeping the size (AC US1/7)", async () => {
    const u = userEvent.setup();
    renderApp("/formulas/KN-07?batch=250kg", { as: "u-tomasz-wrobel" });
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
    await signIn("u-kamil-duda");
    const composition = await getComposition("TN-03", 1);
    const glycerin = composition.phases.flatMap((p) => p.lines).find((l) => l.rawMaterial.code === "S-002");
    if (!glycerin) throw new Error("S-002");
    await changeLine("TN-03", 1, glycerin.id, { phase: "A", rawMaterialCode: "S-002", share: 99, qs: false });
    renderApp("/formulas/TN-03", { as: "u-kamil-duda" });
    const t = await table("TN-03 v1");
    expect(rowOf(t, "S-001 Woda")).toHaveTextContent("S-001 Woda demineralizowanaq.s.––0,05–");
    expect(within(section()).getByText(/Pozostałe składniki przekraczają 100 % o/)).toBeInTheDocument();
    expect(within(section()).getByText("Woda q.s. nie ma masy, a koszt partii jest niepełny.")).toBeInTheDocument();
    // the figures say they are incomplete (review R1-8)
    expect(rowOf(t, "Suma mas")).toHaveTextContent("(niepełny)");
    expect(section()).toHaveTextContent("Koszt 1 kg–");
  });

  it("is not shown to marketing", async () => {
    renderApp("/formulas/KN-07", { as: "u-julia-bak" });
    await screen.findByRole("table", { name: "Wersje receptury KN-07" });
    expect(screen.queryByRole("region", { name: "Partia" })).not.toBeInTheDocument();
  });
});

describe("cost (US-2)", () => {
  it("costs KN-07 v3 at 5 kg from the catalogue prices with the oldest date", async () => {
    renderApp("/formulas/KN-07", { as: "u-tomasz-wrobel" });
    const t = await table();
    expect(rowOf(t, "S-005 HyaluronLow")).toHaveTextContent("10,0 g2150,0021,50 zł");
    expect(rowOf(t, "S-008 GMS SE")).toHaveTextContent("125,0 g21,002,63 zł");
    expect(rowOf(t, "Suma mas")).toHaveTextContent("Koszt partii76,39 zł");
    expect(section()).toHaveTextContent("Koszt 1 kg15,28 zł/kg");
    expect(section()).toHaveTextContent("Ceny z katalogu, najstarsza z dnia 02.09.2026");
  });

  it("uses a price changed in the catalogue for every version", async () => {
    await signIn("u-anna-kowal");
    const s005 = await getRawMaterial("S-005");
    if (!s005) throw new Error("S-005");
    const ingredientId = s005.composition[0]?.ingredientId ?? "";
    await updateRawMaterial("S-005", { tradeName: s005.tradeName, function: s005.function, supplier: s005.supplier, price: 2000, ingredientId });
    renderApp("/formulas/KN-07?version=2", { as: "u-tomasz-wrobel" });
    expect(rowOf(await table("KN-07 v2"), "S-005 HyaluronLow")).toHaveTextContent("2000,0020,00 zł");
  });
});
