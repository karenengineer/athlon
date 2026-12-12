import { CurrencyPipe } from "@angular/common";
import { Component, computed, inject, input } from "@angular/core";
import { I18nService } from "../../core/i18n/i18n.service";

/**
 * A product price. With a discount (an old price above the price) it shows
 * the old price crossed out, then the current price in red. Size follows
 * the surrounding font-size. Checkout always charges `price`.
 */
@Component({
  selector: "app-price-tag",
  imports: [CurrencyPipe],
  template: `
    @if (discounted()) {
      <span class="old" data-testid="old-price"
        ><span class="sr-only">{{ i18n.t("oldPrice") }}: </span
        ><s>{{ +oldPrice()! | currency: "AMD" : "symbol-narrow" : "1.0-0" }}</s>
      </span>
      <strong class="now sale" data-testid="sale-price"
        ><span class="sr-only">{{ i18n.t("newPrice") }}: </span
        >{{ +price() | currency: "AMD" : "symbol-narrow" : "1.0-0" }}</strong
      >
    } @else {
      <strong class="now">{{
        +price() | currency: "AMD" : "symbol-narrow" : "1.0-0"
      }}</strong>
    }
  `,
  styles: `
    :host {
      display: inline-flex;
      flex-wrap: wrap;
      align-items: baseline;
      gap: 0.15em 0.5em;
    }
    .now {
      color: inherit;
      font-size: 1em;
      font-weight: 800;
    }
    .now.sale {
      color: #d7192d;
    }
    .old {
      color: #7a7a80;
      font-size: 0.78em;
      font-weight: 600;
    }
    s {
      text-decoration-thickness: 1.5px;
    }
  `,
})
export class PriceTag {
  readonly i18n = inject(I18nService);
  readonly price = input.required<string>();
  readonly oldPrice = input<string | null | undefined>(null);
  readonly discounted = computed(() => {
    const old = Number(this.oldPrice());
    return (
      this.oldPrice() != null &&
      Number.isFinite(old) &&
      old > Number(this.price())
    );
  });
}
