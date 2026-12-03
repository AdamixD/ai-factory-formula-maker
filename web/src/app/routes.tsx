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
import { can, type Right } from "@/domain/user";
import { FormulaPage } from "@/features/formulas/FormulaPage";
import { FormulasPage } from "@/features/formulas/FormulasPage";
import { formulasSearch } from "@/features/formulas/search";
import { InPreparationPage } from "@/features/placeholder/InPreparationPage";
import { NoAccess } from "@/features/placeholder/NoAccess";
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
// person and gets the product's shell.

function ProductFrame() {
  const session = useSession();
  const path = useCurrentPath();
  if (session.state.status === "loading") return <RoutePending />;
  if (session.state.status === "failed") {
    return <ErrorState className="min-h-screen" description="Nie udało się sprawdzić, kto jest zalogowany." onRetry={session.retry} />;
  }
  if (!session.user) return <Navigate to="/sign-in" search={{ redirect: path === "/" ? "" : path }} replace />;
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
  return <ProductFrame />;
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
const formula = createRoute({
  getParentRoute: () => formulas,
  path: "$number",
  staticData: { title: "Szczegóły receptury" },
  component: () => (
    <RequireRight right={SCREENS.formulas.right}>
      <FormulaPage />
    </RequireRight>
  ),
});
const rawMaterials = createRoute({
  getParentRoute: () => root,
  path: "raw-materials",
  staticData: { title: SCREENS.rawMaterials.title },
  component: () => (
    <RequireRight right={SCREENS.rawMaterials.right}>
      <InPreparationPage
        title={SCREENS.rawMaterials.title}
        description="Katalog surowców handlowych z ceną i składem INCI."
        inPreparation="Katalog surowców pojawi się w kolejnym kroku prototypu."
      />
    </RequireRight>
  ),
});
const ingredients = createRoute({
  getParentRoute: () => root,
  path: "ingredients",
  staticData: { title: SCREENS.ingredients.title },
  component: () => (
    <RequireRight right={SCREENS.ingredients.right}>
      <InPreparationPage
        title={SCREENS.ingredients.title}
        description="Składniki INCI z limitami prawnymi i wewnętrznymi."
        inPreparation="Słownik składników z limitami pojawi się w kolejnym kroku prototypu."
      />
    </RequireRight>
  ),
});
const catalogue = createRoute({
  getParentRoute: () => root,
  path: "catalogue",
  staticData: { title: "UI catalogue" },
  component: CatalogueShowcase,
});

const routeTree = root.addChildren([signIn, home, formulas.addChildren([formulaList, formula]), rawMaterials, ingredients, catalogue]);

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
