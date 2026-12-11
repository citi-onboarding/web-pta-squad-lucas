import { createBrowserRouter } from "react-router-dom";
import type { RouteObject } from "react-router-dom";

import { startPageTransition } from "./layout/page-transition";
import { pagePaths } from "./role-access";
import { CreatePasswordRoute } from "./routes/create-password-route";
import { CustomerDetailRoute } from "./routes/customer-detail-route";
import { MonthlyRevenueDetailRoute } from "./routes/monthly-revenue-detail-route";
import { MyOrderRoute } from "./routes/my-order-route";
import { NotFoundPage } from "./routes/not-found-page";
import { OrderBuilderRoute } from "./routes/order-builder-route";
import { RequireIdentity } from "./routes/require-identity";
import { RootRoute } from "./routes/root-route";
import { RolePage } from "./routes/role-page";
import { RouteErrorPage } from "./routes/route-error-page";
import { SignInRoute } from "./routes/sign-in-route";

export const routes: RouteObject[] = [
  {
    path: "/",
    element: <RootRoute />,
    errorElement: <RouteErrorPage />,
  },
  {
    path: "/entrar",
    element: <SignInRoute />,
    errorElement: <RouteErrorPage />,
  },
  {
    path: "/criar-senha",
    element: <CreatePasswordRoute />,
    errorElement: <RouteErrorPage />,
  },
  ...pagePaths.map((path) => ({
    path,
    element: (
      // The key remounts the guard on each page, which triggers a new check.
      <RequireIdentity key={path}>
        {(user) => <RolePage path={path} user={user} />}
      </RequireIdentity>
    ),
    errorElement: <RouteErrorPage />,
  })),
  {
    path: "/painel/evolucao/:month",
    element: (
      <RequireIdentity key="/painel/evolucao/:month">
        {(user) => <MonthlyRevenueDetailRoute user={user} />}
      </RequireIdentity>
    ),
    errorElement: <RouteErrorPage />,
  },
  {
    path: "/clientes/:id",
    element: (
      <RequireIdentity key="/clientes/:id">
        {(user) => <CustomerDetailRoute user={user} />}
      </RequireIdentity>
    ),
    errorElement: <RouteErrorPage />,
  },
  ...["/pedidos/novo", "/pedidos/:id/editar"].map((path) => ({
    path,
    element: (
      <RequireIdentity key={path}>
        {(user) => <OrderBuilderRoute user={user} />}
      </RequireIdentity>
    ),
    errorElement: <RouteErrorPage />,
  })),
  // Ranked below the static /pedidos/novo by the router.
  {
    path: "/pedidos/:id",
    element: (
      <RequireIdentity key="/pedidos/:id">
        {(user) => <MyOrderRoute user={user} />}
      </RequireIdentity>
    ),
    errorElement: <RouteErrorPage />,
  },
  {
    path: "*",
    element: <NotFoundPage />,
  },
];

export const router = createBrowserRouter(routes);

// Pages outside the frame: they cover the screen on their own.
const standalonePaths = new Set(["/", "/entrar", "/criar-senha"]);

function pathOf(to: Parameters<typeof router.navigate>[0]) {
  if (to === null) return undefined;

  // Resolved against the current address, so that a change of the query
  // string alone, such as the search of customers, stays on the same path.
  const target = typeof to === "string" ? to : (to.pathname ?? "");

  return new URL(target, window.location.href).pathname;
}

// Every move between two pages of the frame, from a menu entry, a link or a
// button, cross-fades instead of showing a blank screen while the next page
// checks the identity. Going back with the browser keeps its own behavior.
const navigate = router.navigate.bind(router);
router.navigate = (
  to: number | Parameters<typeof navigate>[0],
  options?: Parameters<typeof navigate>[1],
) => {
  if (typeof to === "number") return navigate(to);

  const target = pathOf(to);
  const current = window.location.pathname;

  if (
    !document.startViewTransition ||
    target === current ||
    options?.replace === true ||
    target === undefined ||
    standalonePaths.has(target) ||
    standalonePaths.has(current)
  ) {
    return navigate(to, options);
  }

  return new Promise<void>((done) =>
    startPageTransition(() => void navigate(to, options).then(done)),
  );
};
