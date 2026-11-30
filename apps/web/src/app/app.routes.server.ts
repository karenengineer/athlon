import { RenderMode, ServerRoute } from "@angular/ssr";

export const serverRoutes: ServerRoute[] = [
  {
    path: "card-payment-test/**",
    renderMode: RenderMode.Client,
    headers: { "X-Robots-Tag": "noindex, nofollow" },
  },
  {
    // Bank return page: per-shopper and polled client-side, never indexed.
    path: ":locale/payment/:reference",
    renderMode: RenderMode.Client,
    headers: { "X-Robots-Tag": "noindex, nofollow" },
  },
  {
    // Personal review link from the delivery email: never rendered on the
    // server, cached or indexed.
    path: ":locale/review/:token",
    renderMode: RenderMode.Client,
    headers: {
      "X-Robots-Tag": "noindex, nofollow",
      "Referrer-Policy": "no-referrer",
    },
  },
  {
    // Landing pages for the newsletter confirm and unsubscribe links.
    path: ":locale/newsletter/**",
    renderMode: RenderMode.Server,
    headers: {
      "X-Robots-Tag": "noindex, nofollow",
      "Referrer-Policy": "no-referrer",
    },
  },
  {
    path: "admin",
    renderMode: RenderMode.Client,
    headers: { "X-Robots-Tag": "noindex, nofollow" },
  },
  {
    path: "admin/**",
    renderMode: RenderMode.Client,
    headers: { "X-Robots-Tag": "noindex, nofollow" },
  },
  {
    path: "**",
    renderMode: RenderMode.Server,
  },
];
