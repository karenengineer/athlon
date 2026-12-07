import { CurrencyPipe, DOCUMENT } from "@angular/common";
import { AnalyticsService } from "../../core/analytics/analytics.service";
import {
  Component,
  computed,
  effect,
  ElementRef,
  HostListener,
  inject,
  untracked,
  viewChild,
} from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { NavigationStart, Router, RouterLink } from "@angular/router";
import { filter } from "rxjs";
import { Product } from "../../core/api/catalog.models";
import { BasketDrawerService } from "../../core/basket/basket-drawer.service";
import { BasketService } from "../../core/basket/basket.service";
import { I18nService } from "../../core/i18n/i18n.service";
import { BasketSuggestions } from "./basket-suggestions";

const MAX_QUANTITY = 99;
/** Drag the phone sheet down this far to close it. */
const SWIPE_CLOSE_PX = 90;

/**
 * Slide-out basket: a bottom sheet on phones and a side panel on wider
 * screens. Opens after "Add to basket" so shoppers can check out or keep
 * browsing without leaving the page.
 */
@Component({
  selector: "app-basket-drawer",
  imports: [CurrencyPipe, RouterLink, BasketSuggestions],
  templateUrl: "./basket-drawer.html",
  styleUrl: "./basket-drawer.scss",
})
export class BasketDrawer {
  readonly i18n = inject(I18nService);
  readonly basket = inject(BasketService);
  private readonly analytics = inject(AnalyticsService);
  readonly drawer = inject(BasketDrawerService);
  private readonly document = inject(DOCUMENT);
  private readonly panel = viewChild<ElementRef<HTMLElement>>("panel");
  private returnFocus: HTMLElement | null = null;
  private dragStart: number | null = null;
  readonly maxQuantity = MAX_QUANTITY;
  readonly justAdded = computed(() => {
    const id = this.drawer.justAdded();
    return id ? this.basket.items().some((item) => item.id === id) : false;
  });

  constructor() {
    // Close when the shopper navigates anywhere (Checkout, a product, ...).
    inject(Router)
      .events.pipe(
        filter((event) => event instanceof NavigationStart),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.drawer.close());

    effect(() => {
      const open = this.drawer.isOpen();
      untracked(() => (open ? this.onOpen() : this.onClose()));
    });
  }

  @HostListener("document:keydown", ["$event"])
  onKeydown(event: KeyboardEvent): void {
    if (!this.drawer.isOpen()) return;
    if (event.key === "Escape") {
      event.preventDefault();
      this.drawer.close();
      return;
    }
    if (event.key === "Tab") this.trapFocus(event);
  }

  decrease(id: string, quantity: number): void {
    // At 1, minus removes the item, like most shop baskets.
    if (quantity > 1) this.basket.update(id, quantity - 1);
    else this.basket.remove(id);
  }

  increase(id: string, quantity: number): void {
    if (quantity < MAX_QUANTITY) this.basket.update(id, quantity + 1);
  }

  addSuggestion(product: Product): void {
    this.basket.add(product);
  }

  startDrag(event: PointerEvent): void {
    this.dragStart = event.clientY;
  }

  endDrag(event: PointerEvent): void {
    if (this.dragStart === null) return;
    const distance = event.clientY - this.dragStart;
    this.dragStart = null;
    if (distance > SWIPE_CLOSE_PX) this.drawer.close();
  }

  private onOpen(): void {
    this.analytics.viewCart(this.basket.items());
    const view = this.document.defaultView;
    this.returnFocus = this.document.activeElement as HTMLElement | null;
    this.document.body.classList.add("basket-drawer-open");
    // Focus the panel once it has rendered.
    view?.setTimeout(() => {
      this.panel()
        ?.nativeElement.querySelector<HTMLElement>("[data-autofocus]")
        ?.focus();
    });
  }

  private onClose(): void {
    this.document.body.classList.remove("basket-drawer-open");
    const target = this.returnFocus;
    this.returnFocus = null;
    if (target?.isConnected) target.focus();
  }

  private trapFocus(event: KeyboardEvent): void {
    const panel = this.panel()?.nativeElement;
    if (!panel) return;
    const focusable = Array.from(
      panel.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])',
      ),
    ).filter((element) => !element.closest("[inert]"));
    if (!focusable.length) return;
    const first = focusable[0]!;
    const last = focusable[focusable.length - 1]!;
    const active = this.document.activeElement;
    if (event.shiftKey && (active === first || !panel.contains(active))) {
      event.preventDefault();
      last.focus();
    } else if (
      !event.shiftKey &&
      (active === last || !panel.contains(active))
    ) {
      event.preventDefault();
      first.focus();
    }
  }
}
