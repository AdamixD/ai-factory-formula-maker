import {
  createBrowserHistory,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Navigate,
  Outlet,
  RouterProvider,
  type RouterHistory,
} from "@tanstack/react-router";
import { Fragment, type ReactNode, useContext, useEffect, useState } from "react";
import { routeSearch, useCurrentPath } from "@/components/blocks/navigation";
import { ErrorState, NotFound, RouteError, RoutePending } from "@/components/blocks/states";
import { ThemeProvider } from "@/components/ui/theme-provider";
import { can, type Right } from "@/domain/user";
import { ComparisonPage } from "@/features/formulas/ComparisonPage";
import { FormulaPage } from "@/features/formulas/FormulaPage";
import { FormulasPage } from "@/features/formulas/FormulasPage";
import { NewFormulaPage } from "@/features/formulas/NewFormulaPage";
import { SheetPage } from "@/features/formulas/SheetPage";
import { comparisonSearch, formulaSearch, formulasSearch, sheetSearch } from "@/features/formulas/search";
import { IngredientForm } from "@/features/ingredients/IngredientForm";
import { IngredientPage } from "@/features/ingredients/IngredientPage";
import { IngredientsPage } from "@/features/ingredients/IngredientsPage";
import { LimitForm } from "@/features/ingredients/LimitForm";
import { ingredientsSearch } from "@/features/ingredients/search";
import { NoAccess } from "@/features/placeholder/NoAccess";
import { RawMaterialForm } from "@/features/raw-materials/RawMaterialForm";
import { RawMaterialPage } from "@/features/raw-materials/RawMaterialPage";
import { RawMaterialsPage } from "@/features/raw-materials/RawMaterialsPage";
import { rawMaterialsSearch } from "@/features/raw-materials/search";
import { SignInPage } from "@/features/sign-in/SignInPage";
import { signInSearch } from "@/features/sign-in/search";
import { useSession } from "@/lib/session-context";
import { CatalogueShowcase } from "./CatalogueShowcase";
import { ProductShell } from "./ProductShell";
import { ReferenceShell } from "./ReferenceShell";
import { SCREENS } from "./screens";
import { isShowcase, localeFor, SetLocale } from "./showcase";

// The routes of the product (ai-factory-core ADR-0035): the only file that imports the router.
// `staticData.title` names a page for the breadcrumbs and the document title; a page that keeps
// state in the URL validates it with `routeSearch`. Features navigate with Link, useUrlState and
// useRouteParams from @/components/blocks/navigation.
//
// The frame depends on the address (specs/006-walking-skeleton research R3, R4): the start
// screen has none, the catalogue showcase keeps the template's shell, and every other address –
// unknown ones included, so the not-found page sits inside the application – needs a signed-in
// person and gets the product's shell. A document (the formula sheet, US-08) needs a signed-in
// person too but has no shell, so its print holds only the document
// (specs/037-formula-sheet-marketing-view research R1).

/** The address of a document page: the formula sheet. */
const isDocument = (path: string) => /^\/formulas\/[^/]+\/sheet\/?$/.test(path);

function ProductFrame({ document = false }: { document?: boolean }) {
  const session = useSession();
  const path = useCurrentPath();
  if (session.state.status === "loading") return <RoutePending />;
  if (session.state.status === "failed") {
    return <ErrorState className="min-h-screen" description="Nie udało się sprawdzić, kto jest zalogowany." onRetry={session.retry} />;
  }
  if (!session.user) return <Navigate to="/sign-in" search={{ redirect: path === "/" ? "" : path }} replace />;
  if (document) {
    return (
      <ThemeProvider>
        <Fragment key={session.user.id}>
          <Outlet />
        </Fragment>
      </ThemeProvider>
    );
  }
  return (
    <ProductShell user={session.user}>
      {/* A switch of person reloads the page's data for the new person. */}
      <Fragment key={session.user.id}>
        <Outlet />
      </Fragment>
    </ProductShell>
  );
}

function Frame() {
  const path = useCurrentPath();
  const setLocale = useContext(SetLocale);
  const locale = localeFor(path);
  useEffect(() => setLocale(locale), [locale, setLocale]);
  if (path === "/sign-in") return <Outlet />;
  if (isShowcase(path)) {
    return (
      <ReferenceShell>
        <Outlet />
      </ReferenceShell>
    );
  }
  return <ProductFrame document={isDocument(path)} />;
}

/** A screen only roles with `right` may view (FR-20); others see "Brak dostępu". */
function RequireRight({ right, children }: { right: Right; children: ReactNode }) {
  const { user } = useSession();
  return user && can(user.role, right) ? children : <NoAccess />;
}

const root = createRootRoute({ component: Frame, notFoundComponent: NotFound });

const signIn = createRoute({ getParentRoute: () => root, path: "sign-in", ...routeSearch(signInSearch), component: SignInPage });
const home = createRoute({ getParentRoute: () => root, path: "/", component: () => <Navigate to="/formulas" replace /> });
const formulas = createRoute({ getParentRoute: () => root, path: "formulas", staticData: { title: SCREENS.formulas.title } });
const formulaList = createRoute({
  getParentRoute: () => formulas,
  path: "/",
  ...routeSearch(formulasSearch),
  component: () => (
    <RequireRight right={SCREENS.formulas.right}>
      <FormulasPage />
    </RequireRight>
  ),
});
const formulaNew = createRoute({
  getParentRoute: () => formulas,
  path: "new",
  staticData: { title: "Nowa receptura" },
  component: () => (
    <RequireRight right="formulas.edit">
      <NewFormulaPage />
    </RequireRight>
  ),
});
const formula = createRoute({ getParentRoute: () => formulas, path: "$number", staticData: { title: "Szczegóły receptury" } });
const formulaDetails = createRoute({
  getParentRoute: () => formula,
  path: "/",
  ...routeSearch(formulaSearch),
  component: () => (
    <RequireRight right={SCREENS.formulas.right}>
      <FormulaPage />
    </RequireRight>
  ),
});
// "Porównanie" of two versions or variants (US-06, FR-33): not for marketing, like the work in progress.
const formulaCompare = createRoute({
  getParentRoute: () => formula,
  path: "compare",
  staticData: { title: "Porównanie" },
  ...routeSearch(comparisonSearch),
  component: () => (
    <RequireRight right="formulas.viewWork">
      <ComparisonPage />
    </RequireRight>
  ),
});
// "Karta receptury" of an approved version for a batch size (US-08, FR-19): not for marketing (BR-19).
const formulaSheet = createRoute({
  getParentRoute: () => formula,
  path: "sheet",
  staticData: { title: "Karta receptury" },
  ...routeSearch(sheetSearch),
  component: () => (
    <RequireRight right="formulas.viewWork">
      <SheetPage />
    </RequireRight>
  ),
});
const rawMaterials = createRoute({ getParentRoute: () => root, path: "raw-materials", staticData: { title: SCREENS.rawMaterials.title } });
const rawMaterialList = createRoute({
  getParentRoute: () => rawMaterials,
  path: "/",
  ...routeSearch(rawMaterialsSearch),
  component: () => (
    <RequireRight right={SCREENS.rawMaterials.right}>
      <RawMaterialsPage />
    </RequireRight>
  ),
});
const rawMaterialNew = createRoute({
  getParentRoute: () => rawMaterials,
  path: "new",
  staticData: { title: "Dodaj surowiec" },
  component: () => (
    <RequireRight right="rawMaterials.edit">
      <RawMaterialForm />
    </RequireRight>
  ),
});
const rawMaterial = createRoute({ getParentRoute: () => rawMaterials, path: "$code", staticData: { title: "Szczegóły surowca" } });
const rawMaterialDetails = createRoute({
  getParentRoute: () => rawMaterial,
  path: "/",
  component: () => (
    <RequireRight right={SCREENS.rawMaterials.right}>
      <RawMaterialPage />
    </RequireRight>
  ),
});
const rawMaterialEdit = createRoute({
  getParentRoute: () => rawMaterial,
  path: "edit",
  staticData: { title: "Edytuj" },
  component: () => (
    <RequireRight right="rawMaterials.edit">
      <RawMaterialForm />
    </RequireRight>
  ),
});
const ingredients = createRoute({ getParentRoute: () => root, path: "ingredients", staticData: { title: SCREENS.ingredients.title } });
const ingredientList = createRoute({
  getParentRoute: () => ingredients,
  path: "/",
  ...routeSearch(ingredientsSearch),
  component: () => (
    <RequireRight right={SCREENS.ingredients.right}>
      <IngredientsPage />
    </RequireRight>
  ),
});
const ingredientNew = createRoute({
  getParentRoute: () => ingredients,
  path: "new",
  staticData: { title: "Dodaj składnik" },
  component: () => (
    <RequireRight right="ingredients.edit">
      <IngredientForm />
    </RequireRight>
  ),
});
const ingredient = createRoute({ getParentRoute: () => ingredients, path: "$id", staticData: { title: "Szczegóły składnika" } });
const ingredientDetails = createRoute({
  getParentRoute: () => ingredient,
  path: "/",
  component: () => (
    <RequireRight right={SCREENS.ingredients.right}>
      <IngredientPage />
    </RequireRight>
  ),
});
const ingredientEdit = createRoute({
  getParentRoute: () => ingredient,
  path: "edit",
  staticData: { title: "Zmień nazwę" },
  component: () => (
    <RequireRight right="ingredients.edit">
      <IngredientForm />
    </RequireRight>
  ),
});
const limitEdit = createRoute({
  getParentRoute: () => ingredient,
  path: "limits/$kind/$productType",
  staticData: { title: "Edytuj limit" },
  component: () => (
    <RequireRight right="ingredients.edit">
      <LimitForm />
    </RequireRight>
  ),
});
const catalogue = createRoute({
  getParentRoute: () => root,
  path: "catalogue",
  staticData: { title: "UI catalogue" },
  component: CatalogueShowcase,
});

const routeTree = root.addChildren([
  signIn,
  home,
  formulas.addChildren([formulaList, formulaNew, formula.addChildren([formulaDetails, formulaCompare, formulaSheet])]),
  rawMaterials.addChildren([rawMaterialList, rawMaterialNew, rawMaterial.addChildren([rawMaterialDetails, rawMaterialEdit])]),
  ingredients.addChildren([ingredientList, ingredientNew, ingredient.addChildren([ingredientDetails, ingredientEdit, limitEdit])]),
  catalogue,
]);

function createAppRouter(history: RouterHistory) {
  return createRouter({
    routeTree,
    history,
    defaultPendingComponent: RoutePending,
    defaultErrorComponent: RouteError,
    defaultNotFoundComponent: NotFound,
    scrollRestoration: true,
  });
}

const router = createAppRouter(createBrowserHistory());

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

/** The product's router; `initialPath` starts it in memory at that path (tests). */
export function AppRouter({ initialPath }: { initialPath?: string }) {
  const [instance] = useState(() =>
    initialPath ? createAppRouter(createMemoryHistory({ initialEntries: [initialPath] })) : router,
  );
  return <RouterProvider router={instance} />;
}
