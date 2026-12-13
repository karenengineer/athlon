import {
  afterNextRender,
  Component,
  effect,
  ElementRef,
  inject,
  input,
  untracked,
} from "@angular/core";
import { AnalyticsService } from "../../core/analytics/analytics.service";
import { Product } from "../../core/api/catalog.models";
import { ProductCard } from "../product-card/product-card";
import { RevealCoordinator, RevealOnScroll } from "../reveal/reveal-on-scroll";
import { ProductListContext } from "./product-list-context";

@Component({
  selector: "app-product-grid",
  imports: [ProductCard, RevealOnScroll],
  providers: [ProductListContext],
  template: `
    <div class="product-grid" [class.has-insert]="insertAfterFirstRow()">
      @for (product of products(); track product.id; let index = $index) {
        <app-product-card
          [appRevealOnScroll]="!(revealInitialBatch() && index < 8)"
          [product]="product"
          [eager]="eagerFirstRow() && index < 4"
        />
      }
      <ng-content />
    </div>
  `,
  styles: `
    .product-grid {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 18px;
    }
    /* Cards fade in and rise as their row scrolls into view (see RevealOnScroll). */
    app-product-card.reveal-pending {
      opacity: 0;
      transform: translateY(40px);
    }
    app-product-card.reveal-in {
      transition:
        opacity 550ms ease-out,
        transform 650ms cubic-bezier(0.2, 0.7, 0.2, 1);
    }
    @media (prefers-reduced-motion: reduce) {
      app-product-card.reveal-pending {
        opacity: 1;
        transform: none;
      }
    }
    /* Projected content (marked with an order of 1 by its owner) sits after the first row. */
    .has-insert > app-product-card:nth-of-type(n + 5) {
      order: 2;
    }
    @media (max-width: 960px) {
      .product-grid {
        grid-template-columns: repeat(3, minmax(0, 1fr));
      }
      .has-insert > app-product-card:nth-of-type(n + 4) {
        order: 2;
      }
    }
    @media (max-width: 700px) {
      .product-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 10px;
      }
      .has-insert > app-product-card:nth-of-type(n + 3) {
        order: 2;
      }
    }
    @media (max-width: 360px) {
      .product-grid {
        grid-template-columns: minmax(0, 1fr);
        gap: 14px;
      }
      .has-insert > app-product-card:nth-of-type(n + 2) {
        order: 2;
      }
    }
  `,
})
export class ProductGrid {
  /** Analytics list name, e.g. "home" or "catalog". */
  readonly listName = input("");
  private readonly listContext = inject(ProductListContext);
  private readonly analytics = inject(AnalyticsService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly reveal = inject(RevealCoordinator);
  private lastListed = "";

  constructor() {
    effect(() => {
      const name = this.listName();
      const products = this.products();
      this.listContext.name.set(name);
      const key = `${name}|${products.map((product) => product.id).join(",")}`;
      if (!name || !products.length || key === this.lastListed) return;
      this.lastListed = key;
      untracked(() => this.analytics.viewItemList(name, products));
    });

    afterNextRender(() => {
      if (!this.revealInitialBatch() || !this.reveal.enabled) return;
      const initialCards = Array.from(
        this.host.nativeElement.querySelectorAll<HTMLElement>(
          ".product-grid > app-product-card",
        ),
      ).slice(0, 8);
      this.reveal.revealBatch(initialCards);
    });
  }

  readonly products = input.required<Product[]>();
  readonly eagerFirstRow = input(false);
  /** Animates the initial two product rows together when explicitly enabled. */
  readonly revealInitialBatch = input(false);
  /** Places projected content after the first row of cards at every breakpoint. */
  readonly insertAfterFirstRow = input(false);
}
