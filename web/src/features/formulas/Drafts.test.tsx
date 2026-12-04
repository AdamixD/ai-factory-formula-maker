import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { discardVersion, getComposition, startVariant, takeOverVersion } from "@/api/formulas";
import { setRawMaterialActive } from "@/api/raw-materials";
import { signIn, signOut } from "@/api/session";
import { today } from "@/domain/change";
import { renderApp } from "@/test/render";

// Taking over, discarding and copying a draft on the formula page (US-09; FR-22, FR-23, FR-24;
// spec US-1…US-3). KN-07: v2 in force, v3 A (draft, Tomasz Wróbel), v3 B (submitted, Kamil Duda);
// TN-03: v1 A only (draft, Kamil Duda).

const versions = () => screen.findByRole("table", { name: /^Wersje receptury/ });
const section = () => screen.findByRole("region", { name: "Zatwierdzanie" });
const rowOf = (table: HTMLElement, name: string) =>
  within(table)
    .getAllByRole("row")
    .find((row) => new RegExp(`^${name}( ·|wariant|typ)`).test(row.querySelectorAll("td")[1]?.textContent ?? ""));
const dialog = async (name: RegExp | string) => (await screen.findAllByRole("dialog", { name })).at(-1) as HTMLElement;
/** Today in the screens' medium format: unit tests run on the real date. */
const todayText = new Intl.DateTimeFormat("pl", { dateStyle: "medium" }).format(new Date(`${today()}T00:00:00`));
const alertDialog = async (name: RegExp | string) => (await screen.findAllByRole("alertdialog", { name })).at(-1) as HTMLElement;

describe("taking over a draft variant (US-1)", () => {
  it("makes Kamil Duda the author of Tomasz Wróbel's v3 A and records it", async () => {
    const u = userEvent.setup();
    renderApp("/formulas/KN-07?version=v3A", { as: "u-kamil-duda" });
    const approval = await section();
    expect(within(approval).queryByRole("button", { name: "Prześlij do zatwierdzenia" })).not.toBeInTheDocument();
    expect(within(approval).queryByRole("button", { name: "Odrzuć wariant" })).not.toBeInTheDocument();
    await u.click(await within(approval).findByRole("button", { name: "Przejmij wariant" }));
    const confirm = await alertDialog("Przejąć wariant v3 A?");
    expect(confirm).toHaveTextContent("Dotychczasowy autor (Tomasz Wróbel) zostaje wśród osób, które go edytowały");
    await u.click(within(confirm).getByRole("button", { name: "Przejmij wariant" }));
    expect(await screen.findByText("Przejęto wariant v3 A")).toBeInTheDocument();
    expect(await within(await section()).findByText("v3 A · autor: Kamil Duda")).toBeInTheDocument();
    expect(within(await section()).getByRole("button", { name: "Odrzuć wariant" })).toBeInTheDocument();
    expect(rowOf(await versions(), "v3 A")).toHaveTextContent("SzkicKamil Duda");
    const history = await screen.findByRole("table", { name: "Historia wersji v3 A" });
    expect(within(history).getAllByRole("row").at(-1)).toHaveTextContent(/PrzejętyKamil Dudapoprzedni autor: Tomasz Wróbel$/);
  });

  it("offers no take-over of a submitted variant, of one's own draft or to roles that do not edit formulas", async () => {
    const view = renderApp("/formulas/KN-07?version=v3B", { as: "u-tomasz-wrobel" });
    await within(await section()).findByText(/^v3 B · Kamil Duda/);
    expect(screen.queryByRole("button", { name: "Przejmij wariant" })).not.toBeInTheDocument();
    view.unmount();
    const own = renderApp("/formulas/KN-07?version=v3A", { as: "u-tomasz-wrobel" });
    await within(await section()).findByText("v3 A · autor: Tomasz Wróbel");
    expect(screen.queryByRole("button", { name: "Przejmij wariant" })).not.toBeInTheDocument();
    own.unmount();
    for (const person of ["u-piotr-nowicki", "u-ewa-lis"]) {
      const other = renderApp("/formulas/KN-07?version=v3A", { as: person });
      await within(await section()).findByText("v3 A · autor: Tomasz Wróbel");
      expect(screen.queryByRole("button", { name: "Przejmij wariant" })).not.toBeInTheDocument();
      other.unmount();
    }
  });

  it("tells in the dialog that someone else took the variant over in the meantime", async () => {
    const u = userEvent.setup();
    renderApp("/formulas/KN-07?version=v3A", { as: "u-kamil-duda" });
    await u.click(await within(await section()).findByRole("button", { name: "Przejmij wariant" }));
    const confirm = await alertDialog("Przejąć wariant v3 A?");
    await signIn("u-anna-kowal");
    await takeOverVersion("KN-07", "3A", "draft", "u-tomasz-wrobel");
    await signIn("u-kamil-duda");
    await u.click(within(confirm).getByRole("button", { name: "Przejmij wariant" }));
    expect(await within(confirm).findByText("Nie można: Wariant ma już innego autora.")).toBeInTheDocument();
  });
});

describe("a stale page (spec Edge Cases)", () => {
  it("tells why a discard is refused after a take-over and shows the variant's new author", async () => {
    const u = userEvent.setup();
    renderApp("/formulas/KN-07?version=v3A", { as: "u-tomasz-wrobel" });
    await u.click(await within(await section()).findByRole("button", { name: "Odrzuć wariant" }));
    const confirm = await alertDialog("Odrzucić v3 A?");
    await signIn("u-kamil-duda");
    await takeOverVersion("KN-07", "3A", "draft", "u-tomasz-wrobel");
    await signIn("u-tomasz-wrobel");
    await u.click(within(confirm).getByRole("button", { name: "Odrzuć wariant" }));
    expect(await within(confirm).findByText("Nie można: Wariant ma już innego autora.")).toBeInTheDocument();
    // The page under the dialog has reloaded the formula.
    await u.click(within(confirm).getByRole("button", { name: "Anuluj" }));
    expect(await within(await section()).findByText("v3 A · autor: Kamil Duda")).toBeInTheDocument();
    expect(within(await section()).queryByRole("button", { name: "Odrzuć wariant" })).not.toBeInTheDocument();
  });
});

describe("a formula discarded meanwhile (spec Edge Cases)", () => {
  it("leaves for the formula list and says why", async () => {
    const u = userEvent.setup();
    renderApp("/formulas/TN-03", { as: "u-tomasz-wrobel" });
    await u.click(await within(await section()).findByRole("button", { name: "Przejmij wariant" }));
    const confirm = await alertDialog("Przejąć wariant v1 A?");
    await signIn("u-kamil-duda");
    await discardVersion("TN-03", "1A", "draft", "u-kamil-duda");
    await signIn("u-tomasz-wrobel");
    await u.click(within(confirm).getByRole("button", { name: "Przejmij wariant" }));
    expect(await screen.findByText("Receptura TN-03 została odrzucona")).toBeInTheDocument();
    expect(screen.getByText("Wariant nie jest już szkicem.")).toBeInTheDocument();
    expect(await screen.findByRole("heading", { name: "Receptury" })).toBeInTheDocument();
  });
});

describe("copying with an inactive raw material (AC US3/5)", () => {
  it("keeps the line and warns in Skład of the copy", async () => {
    await signIn("u-anna-kowal");
    await setRawMaterialActive("S-012", false);
    await signOut();
    const u = userEvent.setup();
    renderApp("/formulas/KN-07?version=v3B", { as: "u-tomasz-wrobel" });
    await within(await section()).findByText(/^v3 B · Kamil Duda/);
    await u.click(within(await screen.findByRole("region", { name: "Wersje" })).getByRole("button", { name: "Kopiuj recepturę" }));
    const copy = await dialog("Kopiuj recepturę");
    await u.type(within(copy).getByLabelText("Numer nowej receptury"), "KN-25");
    await u.click(within(copy).getByRole("button", { name: "Kopiuj recepturę" }));
    expect(await screen.findByRole("table", { name: "Skład receptury KN-25 v1 A" })).toBeInTheDocument();
    expect(await screen.findByText("Skład zawiera surowiec nieaktywny")).toBeInTheDocument();
  });
});

describe("discarding a draft variant (US-2)", () => {
  it("keeps a row of the discarded variant and shows the version the page opens with", async () => {
    await signIn("u-tomasz-wrobel");
    await startVariant("KN-07", "2");
    await signOut();
    const u = userEvent.setup();
    renderApp("/formulas/KN-07?version=v3C", { as: "u-tomasz-wrobel" });
    await within(await section()).findByText("v3 C · autor: Tomasz Wróbel");
    await u.click(within(await section()).getByRole("button", { name: "Odrzuć wariant" }));
    const confirm = await alertDialog("Odrzucić v3 C?");
    expect(confirm).toHaveTextContent("Tej operacji nie można cofnąć.");
    expect(confirm).toHaveTextContent("zostanie ślad, kto i kiedy go odrzucił");
    await u.click(within(confirm).getByRole("button", { name: "Odrzuć wariant" }));
    expect(await screen.findByText("Odrzucono wariant v3 C")).toBeInTheDocument();
    expect(await screen.findByRole("table", { name: "Skład receptury KN-07 v3 A" })).toBeInTheDocument();
    const row = rowOf(await versions(), "v3 C")!;
    expect(row).toHaveTextContent(`Odrzuconyodrzucenie: Tomasz Wróbel, ${todayText}`);
    expect(within(row).queryByRole("checkbox")).not.toBeInTheDocument();
    expect(within(row).queryByRole("button", { name: "Pokaż v3 C" })).not.toBeInTheDocument();
    // The version choice of "Skład" lists every version but the discarded one (FR-009).
    await u.click(screen.getByLabelText("Wersja"));
    expect(await screen.findByRole("option", { name: /^v3 A/ })).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: /^v3 C/ })).not.toBeInTheDocument();
  });

  it("never shows, chooses or compares a discarded variant named in an address (FR-009)", async () => {
    await signIn("u-tomasz-wrobel");
    await startVariant("KN-07", "2");
    await discardVersion("KN-07", "3C", "draft", "u-tomasz-wrobel");
    await signOut();
    const page = renderApp("/formulas/KN-07?version=v3C", { as: "u-tomasz-wrobel" });
    expect(await screen.findByRole("table", { name: "Skład receptury KN-07 v3 A" })).toBeInTheDocument();
    expect(screen.queryByRole("table", { name: "Historia wersji v3 C" })).not.toBeInTheDocument();
    page.unmount();
    renderApp("/formulas/KN-07/compare?left=v3C&right=v2", { as: "u-tomasz-wrobel" });
    expect(await screen.findByText("Nie ma czego porównać")).toBeInTheDocument();
  });

  it("marks a discarded source in another variant's history", async () => {
    await signIn("u-kamil-duda");
    await startVariant("TN-03", "1A");
    await discardVersion("TN-03", "1A", "draft", "u-kamil-duda");
    await signOut();
    renderApp("/formulas/TN-03?version=v1B", { as: "u-kamil-duda" });
    const history = await screen.findByRole("table", { name: "Historia wersji v1 B" });
    expect(within(history).getAllByRole("row")[1]).toHaveTextContent(/UtworzonyKamil Dudaz v1 A \(odrzucony\)$/);
    expect(rowOf(await versions(), "v1 A")).toHaveTextContent("Odrzucony");
  });

  it("discards TN-03 with its only version and leaves for the formula list", async () => {
    const u = userEvent.setup();
    renderApp("/formulas/TN-03", { as: "u-kamil-duda" });
    await u.click(await within(await section()).findByRole("button", { name: "Odrzuć wariant" }));
    const confirm = await alertDialog("Odrzucić v1 A?");
    expect(confirm).toHaveTextContent("Receptura TN-03 zniknie z listy, bo nie ma innej wersji. Numeru TN-03 nie będzie można użyć ponownie.");
    await u.click(within(confirm).getByRole("button", { name: "Odrzuć wariant" }));
    expect(await screen.findByText("Odrzucono recepturę TN-03")).toBeInTheDocument();
    expect(await screen.findByRole("heading", { name: "Receptury" })).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole("link", { name: "TN-03" })).not.toBeInTheDocument());
  });

  it("offers no discard of a submitted variant or of someone else's draft", async () => {
    const view = renderApp("/formulas/KN-07?version=v3B", { as: "u-kamil-duda" });
    await within(await section()).findByRole("button", { name: "Wycofaj" });
    expect(screen.queryByRole("button", { name: "Odrzuć wariant" })).not.toBeInTheDocument();
    view.unmount();
    renderApp("/formulas/KN-07?version=v3A", { as: "u-anna-kowal" });
    await within(await section()).findByRole("button", { name: "Przejmij wariant" });
    expect(screen.queryByRole("button", { name: "Odrzuć wariant" })).not.toBeInTheDocument();
  });
});

describe("copying a formula (US-3)", () => {
  it("copies KN-07 v3 B into KN-20 and opens it", async () => {
    const u = userEvent.setup();
    renderApp("/formulas/KN-07?version=v3B", { as: "u-tomasz-wrobel" });
    await within(await section()).findByText(/^v3 B · Kamil Duda/);
    await u.click(within(await screen.findByRole("region", { name: "Wersje" })).getByRole("button", { name: "Kopiuj recepturę" }));
    const copy = await dialog("Kopiuj recepturę");
    expect(copy).toHaveTextContent("Kopia: KN-07 v3 B");
    expect(within(copy).getByLabelText("Nazwa")).toHaveValue("Kopia – Krem nawilżający 50 ml");
    await u.type(within(copy).getByLabelText("Numer nowej receptury"), "kn-20");
    await u.clear(within(copy).getByLabelText("Nazwa"));
    await u.type(within(copy).getByLabelText("Nazwa"), "Krem nawilżający – próba");
    await u.click(within(copy).getByRole("button", { name: "Kopiuj recepturę" }));
    expect(await screen.findByText("Utworzono recepturę KN-20")).toBeInTheDocument();
    expect(await screen.findByRole("heading", { name: "KN-20 Krem nawilżający – próba" })).toBeInTheDocument();
    expect(await within(await section()).findByText("v1 A · autor: Tomasz Wróbel")).toBeInTheDocument();
    const history = await screen.findByRole("table", { name: "Historia wersji v1 A" });
    expect(within(history).getAllByRole("row")[1]).toHaveTextContent(/SkopiowanaTomasz Wróbelz KN-07 v3 B$/);
    const codes = async (number: string, key: string) => (await getComposition(number, key)).phases.flatMap((p) => p.lines.map((l) => [p.letter, l.rawMaterial.code, l.share]));
    expect(await codes("KN-20", "1A")).toEqual(await codes("KN-07", "3B"));
  });

  it("shows a number in use or reserved at its field and keeps the dialog open", async () => {
    await signIn("u-kamil-duda");
    await discardVersion("TN-03", "1A", "draft", "u-kamil-duda");
    await signOut();
    const u = userEvent.setup();
    renderApp("/formulas/KN-07", { as: "u-anna-kowal" });
    await u.click(await screen.findByRole("button", { name: "Kopiuj recepturę" }));
    const copy = await dialog("Kopiuj recepturę");
    await u.type(within(copy).getByLabelText("Numer nowej receptury"), "TN-03");
    await u.click(within(copy).getByRole("button", { name: "Kopiuj recepturę" }));
    expect(await within(copy).findAllByText(`Numer TN-03 należał do receptury odrzuconej ${todayText} (odrzucenie: Kamil Duda). Podaj inny numer.`)).not.toHaveLength(0);
    expect(within(copy).getByLabelText("Numer nowej receptury")).toHaveAttribute("aria-invalid", "true");
    await u.clear(within(copy).getByLabelText("Numer nowej receptury"));
    await u.click(within(copy).getByRole("button", { name: "Kopiuj recepturę" }));
    expect(await within(copy).findAllByText("Podaj numer receptury")).not.toHaveLength(0);
  });

  it("offers no copy to regulatory, the head of R&D or marketing", async () => {
    for (const person of ["u-ewa-lis", "u-piotr-nowicki", "u-julia-bak"]) {
      const view = renderApp("/formulas/KN-07", { as: person });
      await versions();
      expect(screen.queryByRole("button", { name: "Kopiuj recepturę" })).not.toBeInTheDocument();
      view.unmount();
    }
  });
});
