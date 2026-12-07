import {
  afterNextRender,
  ApplicationRef,
  Component,
  DOCUMENT,
  inject,
} from "@angular/core";
import { RouterOutlet } from "@angular/router";
import { AnalyticsService } from "./core/analytics/analytics.service";
import { loadChristmasDecorations } from "./core/seasonal/christmas-loader";

@Component({
  selector: "app-root",
  imports: [RouterOutlet],
  template: "<router-outlet />",
})
export class App {
  constructor() {
    const document = inject(DOCUMENT);
    const appRef = inject(ApplicationRef);
    const analytics = inject(AnalyticsService);
    // Seasonal decorations: browser only, once hydration has settled.
    afterNextRender(() => {
      // Analytics: browser only; loads nothing until the visitor accepts.
      analytics.start();
      void appRef.whenStable().then(() => loadChristmasDecorations(document));
    });
  }
}
