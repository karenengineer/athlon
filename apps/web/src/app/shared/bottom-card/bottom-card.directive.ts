import { DOCUMENT, isPlatformBrowser } from "@angular/common";
import {
  afterNextRender,
  DestroyRef,
  Directive,
  ElementRef,
  inject,
  PLATFORM_ID,
} from "@angular/core";

/** Body class while a card is open at the bottom of the screen. */
export const BOTTOM_CARD_CLASS = "bottom-card-open";
/** Height of that card plus a gap; floating buttons sit this much higher. */
export const BOTTOM_CARD_HEIGHT = "--bottom-card-height";
const GAP = 12;

/**
 * Marks a card fixed to the bottom of the screen (cookie banner, install
 * card, "new version" bar). While it is on screen, <body> gets
 * `bottom-card-open` and `--bottom-card-height`, so the floating Instagram
 * and basket buttons and the snow toggle move up above it instead of
 * covering it, and the page bottom stays reachable.
 */
@Directive({ selector: "[appBottomCard]" })
export class BottomCardDirective {
  constructor() {
    if (!isPlatformBrowser(inject(PLATFORM_ID))) return;
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const document = inject(DOCUMENT);
    const root = document.documentElement;
    let observer: ResizeObserver | undefined;
    const update = () =>
      root.style.setProperty(
        BOTTOM_CARD_HEIGHT,
        `${Math.ceil(host.getBoundingClientRect().height) + GAP}px`,
      );
    afterNextRender(() => {
      update();
      document.body.classList.add(BOTTOM_CARD_CLASS);
      if (typeof ResizeObserver !== "undefined") {
        observer = new ResizeObserver(update);
        observer.observe(host);
      }
    });
    inject(DestroyRef).onDestroy(() => {
      observer?.disconnect();
      document.body.classList.remove(BOTTOM_CARD_CLASS);
      root.style.removeProperty(BOTTOM_CARD_HEIGHT);
    });
  }
}
