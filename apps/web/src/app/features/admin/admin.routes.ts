import { Routes } from "@angular/router";
import { AdminRoot } from "./admin-root";
import { adminAuthGuard } from "./auth/admin-auth.guard";
import { adminDirtyFormGuard } from "./shared/admin-dirty-form.guard";

export const adminRoutes: Routes = [
  {
    path: "",
    component: AdminRoot,
    children: [
      {
        path: "login",
        loadComponent: () =>
          import("./auth/login-page").then((module) => module.LoginPage),
      },
      {
        path: "",
        canActivate: [adminAuthGuard],
        loadComponent: () =>
          import("./admin-shell").then((module) => module.AdminShell),
        children: [
          {
            path: "finance",
            loadChildren: () =>
              import("./finance/finance.routes").then(
                (module) => module.financeRoutes,
              ),
          },
          {
            path: "sandbox-payments",
            loadComponent: () =>
              import("./sandbox-payments/sandbox-payments-page").then(
                (module) => module.SandboxPaymentsPage,
              ),
          },
          {
            path: "products/new",
            canDeactivate: [adminDirtyFormGuard],
            loadComponent: () =>
              import("./products/product-editor").then(
                (module) => module.ProductEditor,
              ),
          },
          {
            path: "products/:id/edit",
            canDeactivate: [adminDirtyFormGuard],
            loadComponent: () =>
              import("./products/product-editor").then(
                (module) => module.ProductEditor,
              ),
          },
          {
            path: "products",
            loadComponent: () =>
              import("./products/product-list").then(
                (module) => module.ProductList,
              ),
          },
          {
            path: "categories/new",
            canDeactivate: [adminDirtyFormGuard],
            loadComponent: () =>
              import("./categories/category-editor").then(
                (module) => module.CategoryEditor,
              ),
          },
          {
            path: "categories/:id/edit",
            canDeactivate: [adminDirtyFormGuard],
            loadComponent: () =>
              import("./categories/category-editor").then(
                (module) => module.CategoryEditor,
              ),
          },
          {
            path: "categories",
            loadComponent: () =>
              import("./categories/category-list").then(
                (module) => module.CategoryList,
              ),
          },
          {
            path: "brands/new",
            canDeactivate: [adminDirtyFormGuard],
            loadComponent: () =>
              import("./brands/brand-editor").then(
                (module) => module.BrandEditor,
              ),
          },
          {
            path: "brands/:id/edit",
            canDeactivate: [adminDirtyFormGuard],
            loadComponent: () =>
              import("./brands/brand-editor").then(
                (module) => module.BrandEditor,
              ),
          },
          {
            path: "orders",
            loadComponent: () =>
              import("./orders/order-list").then((module) => module.OrderList),
          },
          {
            path: "subscribers/send",
            loadComponent: () =>
              import("./newsletter/newsletter-compose-page").then(
                (module) => module.NewsletterComposePage,
              ),
          },
          {
            path: "subscribers",
            loadComponent: () =>
              import("./newsletter/subscribers-page").then(
                (module) => module.SubscribersPage,
              ),
          },
          {
            path: "reviews",
            loadComponent: () =>
              import("./reviews/review-list").then(
                (module) => module.ReviewList,
              ),
          },
          {
            path: "brands",
            loadComponent: () =>
              import("./brands/brand-list").then((module) => module.BrandList),
          },
          {
            path: "",
            pathMatch: "full",
            loadComponent: () =>
              import("./dashboard/dashboard-page").then(
                (module) => module.DashboardPage,
              ),
          },
        ],
      },
      { path: "**", redirectTo: "" },
    ],
  },
];
