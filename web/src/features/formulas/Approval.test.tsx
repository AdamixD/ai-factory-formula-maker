import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { addLine, changeLine, createFormula, getComposition, requestDeviation, submitVersion } from "@/api/formulas";
import { signIn, signOut } from "@/api/session";
import { renderApp } from "@/test/render";

// The section "Zatwierdzanie", its dialogs, the deviation column of the limit table and the
// history on the formula page (US-05; specs/020-version-approval spec US-1…US-3).

const section = () => screen.findByRole("region", { name: "Zatwierdzanie" });
const history = () => screen.findByRole("table", { name: /^Historia wersji v/ });
const limits = () => screen.findByRole("table", { name: "Limity składników" });
const rowOf = (table: HTMLElement, text: string) => within(table).getAllByRole("row").find((row) => row.textContent?.includes(text));
const dialog = async (name: RegExp | string) => (await screen.findAllByRole("dialog", { name })).at(-1) as HTMLElement;
const confirmation = async (name: string) => (await screen.findAllByRole("alertdialog", { name })).at(-1) as HTMLElement;

/** KN-07 v3 with its water marked q.s. (total 100 %), as Tomasz Wróbel, then signed out. */
async function kn07Within() {
  await signIn("u-tomasz-wrobel");
  const composition = await getComposition("KN-07", 3);
  const water = composition.phases[0]!.lines.find((l) => l.rawMaterial.code === "S-001")!;
  await changeLine("KN-07", 3, water.id, { phase: "A", rawMaterialCode: "S-001", share: null, qs: true });
  await signOut();
}

describe("submit and withdraw (US-1)", () => {
  it("refuses KN-07 v3 at 99,980 % and lists what blocks its approval", async () => {
    const u = userEvent.setup();
    renderApp("/formulas/KN-07", { as: "u-tomasz-wrobel" });
    const bar = await section();
    expect(await within(bar).findByText(/v3: Szkic – autor: Tomasz Wróbel\./)).toBeInTheDocument();
    expect(await within(bar).findByText("Suma składu to 99,980 %; przesłać można tylko 100,00 % ±0,01 %.")).toBeInTheDocument();
    expect(bar).toHaveTextContent("Phenoxyethanol przekracza limit wewnętrzny 0,800 % – wymaga przyjętego odstępstwa.");
    expect(bar).toHaveTextContent("3 ostrzeżenia do potwierdzenia przez zatwierdzającego.");
    await u.click(within(bar).getByRole("button", { name: "Prześlij do zatwierdzenia" }));
    expect(await within(bar).findByRole("alert")).toHaveTextContent("Nie można wykonać działaniaSuma składu to 99,980 %");
  });

  it("submits a draft within the tolerance, locks it and lets the author withdraw it", async () => {
    await kn07Within();
    const u = userEvent.setup();
    renderApp("/formulas/KN-07", { as: "u-tomasz-wrobel" });
    const bar = await section();
    await u.click(await within(bar).findByRole("button", { name: "Prześlij do zatwierdzenia" }));
    expect(await screen.findByText("Przesłano v3 do zatwierdzenia")).toBeInTheDocument();
    expect(await within(bar).findByText(/v3: Przesłana .* przez Tomasz Wróbel; czeka na decyzję recenzenta\./)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Dodaj fazę/ })).not.toBeInTheDocument();
    expect(rowOf(await history(), "Przesłana do zatwierdzenia")).toHaveTextContent("Tomasz Wróbel");
    await u.click(within(bar).getByRole("button", { name: "Wycofaj" }));
    await u.click(within(await confirmation("Wycofać v3 do szkicu?")).getByRole("button", { name: "Wycofaj do szkicu" }));
    expect(await within(bar).findByText(/v3: Szkic/)).toBeInTheDocument();
    expect(await screen.findByRole("button", { name: "Dodaj fazę D" })).toBeInTheDocument();
  });

  it("offers no approval action to regulatory", async () => {
    renderApp("/formulas/ŻM-04", { as: "u-ewa-lis" });
    const bar = await section();
    await within(bar).findByText(/v2: Przesłana/);
    expect(within(bar).queryAllByRole("button")).toEqual([]);
  });
});

describe("approve or return (US-2)", () => {
  it("approves ŻM-04 v2 once every warning is ticked and supersedes v1", async () => {
    const u = userEvent.setup();
    renderApp("/formulas/ŻM-04", { as: "u-anna-kowal" });
    const bar = await section();
    await u.click(await within(bar).findByRole("button", { name: "Zatwierdź" }));
    const approve = await dialog("Zatwierdzić wersję v2?");
    const confirm = within(approve).getByRole("button", { name: "Zatwierdź wersję" });
    const boxes = within(approve).getAllByRole("checkbox");
    expect(boxes.length).toBeGreaterThan(0);
    expect(confirm).toBeDisabled();
    for (const box of boxes) await u.click(box);
    expect(confirm).toBeEnabled();
    await u.click(confirm);
    expect(await screen.findByText("Zatwierdzono v2")).toBeInTheDocument();
    expect(await within(bar).findByText(/v2: Zatwierdzona .* przez Anna Kowal; tylko do odczytu\./)).toBeInTheDocument();
    const versions = await screen.findByRole("table", { name: "Wersje receptury ŻM-04" });
    expect(rowOf(versions, "v1")).toHaveTextContent("Zastąpiona");
    expect(rowOf(await history(), "Zatwierdzona")).toHaveTextContent("Potwierdzone ostrzeżenia:");
  });

  it("returns a version only with a comment, which its author then sees above the composition", async () => {
    const u = userEvent.setup();
    const { unmount } = renderApp("/formulas/ŻM-04", { as: "u-anna-kowal" });
    await u.click(await within(await section()).findByRole("button", { name: "Zwróć" }));
    const giveBack = await dialog("Zwrócić v2 do poprawy?");
    await u.click(within(giveBack).getByRole("button", { name: "Zwróć do poprawy" }));
    expect(await within(giveBack).findAllByText("Wpisz komentarz")).not.toHaveLength(0);
    await u.type(within(giveBack).getByLabelText("Komentarz dla autora"), "Proszę obniżyć pH.");
    await u.click(within(giveBack).getByRole("button", { name: "Zwróć do poprawy" }));
    expect(await screen.findByText("Zwrócono v2 do poprawy")).toBeInTheDocument();
    unmount();
    renderApp("/formulas/ŻM-04", { as: "u-kamil-duda" });
    const bar = await section();
    expect(await within(bar).findByText(/^Zwrócona do poprawy .* – Anna Kowal$/)).toBeInTheDocument();
    expect(bar).toHaveTextContent("Proszę obniżyć pH.");
  });

  it("shows ML-09 v2's earlier return and its history", async () => {
    renderApp("/formulas/ML-09", { as: "u-magdalena-sowa" });
    const bar = await section();
    expect(await within(bar).findByText("Zwrócona do poprawy 26 lis 2026 – Anna Kowal")).toBeInTheDocument();
    const rows = within(await history()).getAllByRole("row").slice(1);
    expect(rows.map((r) => within(r).getAllByRole("cell")[1]?.textContent)).toEqual(["Przesłana do zatwierdzenia", "Zwrócona do poprawy"]);
  });

  it("tells a reviewer who edited the version why there is no approval", async () => {
    await signIn("u-anna-kowal");
    await createFormula({ number: "TN-09", name: "Tonik testowy", productType: "rinse-off" });
    await addLine("TN-09", 1, { phase: "A", rawMaterialCode: "S-001", share: null, qs: true });
    await submitVersion("TN-09", 1, "draft");
    await signOut();
    renderApp("/formulas/TN-09", { as: "u-anna-kowal" });
    const bar = await section();
    expect(await within(bar).findByText("Wersję zatwierdza recenzent, który jej nie edytował.")).toBeInTheDocument();
    expect(within(bar).queryByRole("button", { name: "Zatwierdź" })).not.toBeInTheDocument();
  });
});

describe("deviations (US-3)", () => {
  it("lets the author request a deviation in the limit table", async () => {
    const u = userEvent.setup();
    renderApp("/formulas/KN-07", { as: "u-tomasz-wrobel" });
    await u.click(await within(await limits()).findByRole("button", { name: "Poproś o odstępstwo: Phenoxyethanol" }));
    const request = await dialog("Odstępstwo: Phenoxyethanol");
    await u.type(within(request).getByLabelText("Uzasadnienie"), "Konserwacja przy pH 6,0.");
    await u.click(within(request).getByRole("button", { name: "Poproś o odstępstwo" }));
    expect(await screen.findByText("Poproszono o odstępstwo: Phenoxyethanol")).toBeInTheDocument();
    await waitFor(async () => expect(rowOf(await limits(), "Phenoxyethanol")).toHaveTextContent("Odstępstwo do decyzjiTomasz Wróbel"));
    expect(within(await limits()).queryByRole("button", { name: "Poproś o odstępstwo: Phenoxyethanol" })).not.toBeInTheDocument();
  });

  it("lets the head of R&D accept a request, and reject one only with a comment", async () => {
    await signIn("u-tomasz-wrobel");
    await requestDeviation("KN-07", 3, "draft", "Phenoxyethanol", "Konserwacja przy pH 6,0.");
    await signOut();
    const u = userEvent.setup();
    renderApp("/formulas/KN-07", { as: "u-piotr-nowicki" });
    const bar = await section();
    expect(await within(bar).findByText("Konserwacja przy pH 6,0.")).toBeInTheDocument();
    await u.click(within(await limits()).getByRole("button", { name: "Odrzuć odstępstwo: Phenoxyethanol" }));
    const reject = await dialog("Odrzucić odstępstwo: Phenoxyethanol?");
    await u.click(within(reject).getByRole("button", { name: "Odrzuć odstępstwo" }));
    expect(await within(reject).findAllByText("Wpisz komentarz")).not.toHaveLength(0);
    await u.click(within(reject).getByRole("button", { name: "Anuluj" }));
    await u.click(within(bar).getByRole("button", { name: "Przyjmij" }));
    await u.click(within(await confirmation("Przyjąć odstępstwo: Phenoxyethanol?")).getByRole("button", { name: "Przyjmij odstępstwo" }));
    expect(await screen.findByText("Przyjęto odstępstwo: Phenoxyethanol")).toBeInTheDocument();
    await waitFor(async () => expect(rowOf(await limits(), "Phenoxyethanol")).toHaveTextContent("Odstępstwo przyjętedr Piotr Nowicki"));
    expect(bar).not.toHaveTextContent("wymaga przyjętego odstępstwa");
  });

  it("marks a formula with a pending request on the list and filters by it", async () => {
    await signIn("u-tomasz-wrobel");
    await requestDeviation("KN-07", 3, "draft", "Phenoxyethanol", "Konserwacja.");
    await signOut();
    renderApp("/formulas?deviation=%5B%22pending%22%5D", { as: "u-piotr-nowicki" });
    const table = await screen.findByRole("table", { name: "Receptury" });
    await waitFor(() => expect(within(table).getAllByRole("row")).toHaveLength(2));
    expect(rowOf(table, "KN-07")).toHaveTextContent("Odstępstwo do decyzji");
  });
});
