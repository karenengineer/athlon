import {
  afterNextRender,
  ApplicationRef,
  Component,
  DOCUMENT,
  inject,
} from "@angular/core";
import { RouterOutlet } from "@angular/router";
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
    // Seasonal decorations: browser only, once hydration has settled.
    afterNextRender(() => {
      void appRef.whenStable().then(() => loadChristmasDecorations(document));
    });
  }
}
