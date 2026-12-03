import {
  afterNextRender,
  ApplicationRef,
  Component,
  DOCUMENT,
  inject,
} from "@angular/core";
import { RouterOutlet } from "@angular/router";

/** Desktop shows `.brand`; at 860px and below the header shows `.mobile-brand`. */
const MOBILE_HEADER = "(max-width: 860px)";

@Component({
  selector: "app-root",
  imports: [RouterOutlet],
  template: "<router-outlet />",
})
export class App {
  constructor() {
    const document = inject(DOCUMENT);
    const appRef = inject(ApplicationRef);
    // Seasonal decorations (public/christmas.js): browser only, after
    // hydration, never in admin. The script decides the season itself
    // (Dec 1 – Jan 10, or ?xmas=1).
    afterNextRender(() => {
      void appRef.whenStable().then(() => {
        const window = document.defaultView;
        if (!window || window.location.pathname.startsWith("/admin")) return;
        const mobile = window.matchMedia(MOBILE_HEADER).matches;
        Object.assign(window, {
          XMAS_CONFIG: {
            hatTarget: mobile ? ".mobile-brand" : ".brand .favicon-logo",
            lightsTarget: "app-header",
            // Fits the 64px (desktop) / 44px (mobile) round logo.
            hatScale: 0.85,
            // A touch deeper than the default so flakes read on the light
            // grey sections as well as the black hero.
            snowColor: "#9cc0e6",
          },
        });
        const script = document.createElement("script");
        script.src = "/christmas.js";
        script.defer = true;
        document.body.appendChild(script);
      });
    });
  }
}
