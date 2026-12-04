import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { addLine, approveVersion, changeLine, getComposition, removeLine, requestDeviation, startVariant } from "@/api/formulas";
import { signIn, signOut } from "@/api/session";
import { renderApp } from "@/test/render";

// Parallel variants on the formula page and the comparison (US-06; FR-32, FR-33; spec US-1…US-4).
// KN-07: v2 in force, v3 A (draft, Tomasz Wróbel), v3 B (submitted, Kamil Duda); TN-03: v1 A only.

const versions = () => screen.findByRole("table", { name: /^Wersje receptury/ });
const section = () => screen.findByRole("region", { name: "Zatwierdzanie" });
/** The row of a version by its name, as the first text of its name cell ("v3 A", "v3 A · pokazana"). */
const rowOf = (table: HTMLElement, name: string) =>
  within(table)
    .getAllByRole("row")
    .find((row) => new RegExp(`^${name}( ·|wariant|typ)`).test(row.querySelectorAll("td")[1]?.textContent ?? ""));
const dialog = async (name: RegExp | string) => (await screen.findAllByRole("dialog", { name })).at(-1) as HTMLElement;
const KN07_WARNINGS = ["Ethylhexylglycerin", "Parfum", "Citric Acid"];

describe("the version a page opens with (Clarification 7)", () => {
  it("opens the viewer's own open variant, otherwise the one changed last", async () => {
    renderApp("/formulas/KN-07", { as: "u-tomasz-wrobel" });
    expect(await screen.findByRole("table", { name: "Skład receptury KN-07 v3 A" })).toBeInTheDocument();
  });

  it("opens the open variant changed last for someone without one", async () => {
    renderApp("/formulas/KN-07", { as: "u-anna-kowal" });
    expect(await screen.findByRole("table", { name: "Skład receptury KN-07 v3 B" })).toBeInTheDocument();
    expect(rowOf(await versions(), "v3 B")).toHaveTextContent("v3 B · pokazana");
  });

  it("chooses another version from its name in Wersje", async () => {
    const u = userEvent.setup();
    renderApp("/formulas/KN-07", { as: "u-anna-kowal" });
    await screen.findByRole("table", { name: "Skład receptury KN-07 v3 B" });
    await u.click(within(await versions()).getByRole("button", { name: "Pokaż v3 A" }));
    expect(await screen.findByRole("table", { name: "Skład receptury KN-07 v3 A" })).toBeInTheDocument();
    expect(await within(await section()).findByText("v3 A · autor: Tomasz Wróbel")).toBeInTheDocument();
  });
});

describe("starting a variant (US-1)", () => {
  it("creates v3 C from v2 and shows it with its start in the history", async () => {
    const u = userEvent.setup();
    renderApp("/formulas/KN-07", { as: "u-tomasz-wrobel" });
    await u.click(await screen.findByRole("button", { name: "Nowy wariant" }));
    const create = await dialog("Utworzyć wariant v3 C?");
    expect(within(create).getByText("v2 · wersja obowiązująca")).toBeInTheDocument();
    await u.click(within(create).getByRole("button", { name: "Utwórz wariant" }));
    expect(await screen.findByText("Utworzono wariant v3 C")).toBeInTheDocument();
    expect(await screen.findByRole("table", { name: "Skład receptury KN-07 v3 C" })).toBeInTheDocument();
    const history = await screen.findByRole("table", { name: "Historia wersji v3 C" });
    expect(within(history).getAllByRole("row")[1]).toHaveTextContent(/UtworzonyTomasz Wróbelz v2$/);
    expect(rowOf(await versions(), "v3 C")).toHaveTextContent("SzkicTomasz Wróbel");
  });

  it("asks which open variant to copy when the formula has no version in force", async () => {
    const u = userEvent.setup();
    renderApp("/formulas/TN-03", { as: "u-kamil-duda" });
    await u.click(await screen.findByRole("button", { name: "Nowy wariant" }));
    const create = await dialog("Utworzyć wariant v1 B?");
    expect(within(create).getByLabelText("Kopia wariantu")).toHaveTextContent("v1 A · Szkic · Kamil Duda");
    await u.click(within(create).getByRole("button", { name: "Utwórz wariant" }));
    expect(await screen.findByRole("table", { name: "Skład receptury TN-03 v1 B" })).toBeInTheDocument();
  });

  it("offers no new variant to the head of R&D, regulatory or marketing", async () => {
    for (const person of ["u-piotr-nowicki", "u-ewa-lis", "u-julia-bak"]) {
      const view = renderApp("/formulas/KN-07", { as: person });
      await versions();
      expect(screen.queryByRole("button", { name: "Nowy wariant" })).not.toBeInTheDocument();
      view.unmount();
    }
  });
});

describe("the letters A–Z (AC US1/5)", () => {
  it("disables Nowy wariant with its reason once the version has variants A–Z", async () => {
    await signIn("u-kamil-duda");
    for (let i = 0; i < 25; i += 1) await startVariant("TN-03", "1A");
    await signOut();
    renderApp("/formulas/TN-03", { as: "u-kamil-duda" });
    const button = await screen.findByRole("button", { name: "Nowy wariant" });
    expect(button).toBeDisabled();
    expect(button).toHaveAccessibleDescription("Wersja ma już warianty A–Z.");
  });
});

describe("ticking two versions (US-3)", () => {
  it("enables Porównaj for two ticked rows only and links to the comparison", async () => {
    const u = userEvent.setup();
    renderApp("/formulas/KN-07", { as: "u-anna-kowal" });
    const table = await versions();
    expect(screen.getByRole("button", { name: "Porównaj" })).toBeDisabled();
    await u.click(within(table).getByRole("checkbox", { name: "Porównaj v3 B" }));
    expect(screen.getByRole("button", { name: "Porównaj" })).toBeDisabled();
    await u.click(within(table).getByRole("checkbox", { name: "Porównaj v3 A" }));
    expect(within(table).getByRole("checkbox", { name: "Porównaj v2" })).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByText("Zaznaczone: v3 A i v3 B. Aby wybrać inną wersję, odznacz jedną z nich.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Porównaj" })).toHaveAttribute("href", "/formulas/KN-07/compare?left=v3A&right=v3B");
  });

  it("has no tick boxes for marketing", async () => {
    renderApp("/formulas/KN-07", { as: "u-julia-bak" });
    expect(within(await versions()).queryByRole("checkbox")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Porównaj" })).not.toBeInTheDocument();
  });
});

describe("Porównanie (US-3)", () => {
  it("marks the different shares of v3 A and v3 B with their signed differences", async () => {
    renderApp("/formulas/KN-07/compare?left=3A&right=3B", { as: "u-anna-kowal" });
    const table = await screen.findByRole("table", { name: "Porównanie v3 A i v3 B" });
    const row = (code: string) => within(table).getAllByRole("row").find((r) => r.textContent?.startsWith(code));
    expect(row("S-001")).toHaveTextContent("A72,230A72,250inny udział +0,020");
    expect(row("S-011")).toHaveTextContent("inny udział −0,300");
    expect(row("S-012")).toHaveTextContent("inny udział +0,300");
    expect(row("S-002")).toHaveTextContent("A5,000A5,000–");
    expect(within(table).getByRole("rowheader", { name: "Faza C · chłodzenia (cool-down)" })).toBeInTheDocument();
    expect(within(table).getAllByRole("row").at(-1)).toHaveTextContent("Suma % w/w99,980100,000");
    expect(screen.queryByText("Brak różnic")).not.toBeInTheDocument();
  });

  it("swaps the sides and the signs", async () => {
    const u = userEvent.setup();
    renderApp("/formulas/KN-07/compare?left=3A&right=3B", { as: "u-anna-kowal" });
    await screen.findByRole("table", { name: "Porównanie v3 A i v3 B" });
    await u.click(screen.getByRole("button", { name: "Zamień strony" }));
    const table = await screen.findByRole("table", { name: "Porównanie v3 B i v3 A" });
    expect(within(table).getAllByRole("row").find((r) => r.textContent?.startsWith("S-011"))).toHaveTextContent("inny udział +0,300");
  });

  it("says Brak różnic for identical compositions and marks q.s. water", async () => {
    renderApp("/formulas/KN-07/compare?left=1&right=2", { as: "u-tomasz-wrobel" });
    const table = await screen.findByRole("table", { name: "Porównanie v1 i v2" });
    expect(within(table).getAllByRole("row").find((r) => r.textContent?.startsWith("S-001"))).toHaveTextContent("q.s.");
    expect(screen.queryByText("Brak różnic")).not.toBeInTheDocument();
    const u = userEvent.setup();
    await u.click(screen.getByRole("link", { name: "Wróć do receptury" }));
    await u.click(await screen.findByRole("button", { name: "Nowy wariant" }));
    await u.click(within(await dialog("Utworzyć wariant v3 C?")).getByRole("button", { name: "Utwórz wariant" }));
    await screen.findByRole("table", { name: "Skład receptury KN-07 v3 C" });
    const table2 = await versions();
    await u.click(within(table2).getByRole("checkbox", { name: "Porównaj v3 C" }));
    await u.click(within(table2).getByRole("checkbox", { name: "Porównaj v2" }));
    await u.click(screen.getByRole("link", { name: "Porównaj" }));
    expect(await screen.findByText("Brak różnic")).toBeInTheDocument();
  });

  it("marks lines on one side only and in another phase (Clarification, Sample KN-07 v3 B)", async () => {
    await signIn("u-tomasz-wrobel");
    await startVariant("KN-07", "2");
    const lines = (await getComposition("KN-07", "3C")).phases.flatMap((p) => p.lines);
    await addLine("KN-07", "3C", { phase: "B", rawMaterialCode: "S-017", share: 1, qs: false });
    await removeLine("KN-07", "3C", lines.find((l) => l.rawMaterial.code === "S-005")!.id);
    await changeLine("KN-07", "3C", lines.find((l) => l.rawMaterial.code === "S-016")!.id, { phase: "A", rawMaterialCode: "S-016", share: 0.05, qs: false });
    await signOut();
    renderApp("/formulas/KN-07/compare?left=v2&right=v3C", { as: "u-tomasz-wrobel" });
    const table = await screen.findByRole("table", { name: "Porównanie v2 i v3 C" });
    const row = (code: string) => within(table).getAllByRole("row").find((r) => r.textContent?.startsWith(code));
    expect(row("S-005")).toHaveTextContent("tylko w v2");
    expect(row("S-016")).toHaveTextContent("C0,050A0,050inna faza");
    expect(within(table).getByRole("rowheader", { name: "Tylko w v3 C" })).toBeInTheDocument();
    expect(row("S-017")).toHaveTextContent("––B1,000tylko w v3 C");
  });

  it("explains an address without two versions of the formula", async () => {
    renderApp("/formulas/KN-07/compare?left=3A&right=9Z", { as: "u-anna-kowal" });
    expect(await screen.findByText("Nie ma czego porównać")).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: "Wróć do receptury" }).length).toBeGreaterThan(0);
  });

  it("is not for marketing", async () => {
    renderApp("/formulas/KN-07/compare?left=1&right=2", { as: "u-julia-bak" });
    expect(await screen.findByText(/Brak dostępu/)).toBeInTheDocument();
  });
});

describe("approving one variant (US-2)", () => {
  it("warns which variants close and then shows the not-selected variant to its author", async () => {
    const u = userEvent.setup();
    renderApp("/formulas/KN-07?version=3B", { as: "u-anna-kowal" });
    await u.click(await within(await section()).findByRole("button", { name: "Zatwierdź" }));
    const approve = await dialog("Zatwierdzić wersję v3 B?");
    expect(within(approve).getByText("Zatwierdzenie zamknie jako niewybrane: v3 A (szkic).")).toBeInTheDocument();
    for (const inci of KN07_WARNINGS) await u.click(within(approve).getByRole("checkbox", { name: new RegExp(inci) }));
    await u.click(within(approve).getByRole("button", { name: "Zatwierdź wersję" }));
    expect(await screen.findByText("Zatwierdzono v3 B")).toBeInTheDocument();
    const table = await versions();
    await waitFor(() => expect(rowOf(table, "v3")).toHaveTextContent("wariant B"));
    expect(rowOf(table, "v3 A")).toHaveTextContent("Niewybrany");
    expect(rowOf(table, "v2")).toHaveTextContent("Zastąpiona");
  });

  it("names the approved variant, its approver and date on a variant not selected", async () => {
    await signIn("u-tomasz-wrobel");
    await requestDeviation("KN-07", "3A", "draft", "Phenoxyethanol", "Konserwacja wymaga 0,9 %.");
    await signIn("u-anna-kowal");
    await approveVersion("KN-07", "3B", "submitted", KN07_WARNINGS);
    await signOut();
    renderApp("/formulas/KN-07?version=3A", { as: "u-tomasz-wrobel" });
    const bar = await section();
    expect(await within(bar).findByText("Wariant niewybrany")).toBeInTheDocument();
    expect(within(bar).getByText(/^Zatwierdzono v3 \(wariant B\): Anna Kowal,/)).toBeInTheDocument();
    expect(within(bar).queryByRole("button")).not.toBeInTheDocument();
    const history = await screen.findByRole("table", { name: "Historia wersji v3 A" });
    expect(history).toHaveTextContent("Prośba o odstępstwo wygasłaAnna KowalPhenoxyethanol – wariant niewybrany");
    expect(history).toHaveTextContent("Wariant niewybranyAnna Kowalzatwierdzono v3 (wariant B)");
    const limits = await screen.findByRole("table", { name: "Limity składników" });
    await waitFor(() => expect(within(limits).getAllByRole("row").find((r) => r.textContent?.includes("Phenoxyethanol"))).toHaveTextContent("Prośba wygasłaTomasz Wróbel"));
    expect(within(limits).queryByRole("button", { name: /odstępstw/ })).not.toBeInTheDocument();
  });
});

describe("the formula list with several variants (US-4)", () => {
  it("lists KN-07 under Szkic as well, by any of its variants", async () => {
    renderApp('/formulas?work=%5B%22draft%22%5D', { as: "u-anna-kowal" });
    const table = await screen.findByRole("table", { name: /Receptury/ });
    await waitFor(() => expect(within(table).getAllByRole("link").map((l) => l.textContent)).toEqual(["KN-07", "ML-09", "TN-03"]));
  });
});
