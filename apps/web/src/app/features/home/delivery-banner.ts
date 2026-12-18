import { Component, computed, inject } from "@angular/core";
import { I18nService, Locale } from "../../core/i18n/i18n.service";

interface DeliveryCopy {
  title: string;
  carrier: string;
  routes: readonly { from: string; to: string; days: string; unit: string }[];
  note: string;
}

/**
 * Delivery promise under the home hero: free delivery across Armenia with
 * HayPost, within Yerevan and from Yerevan to other cities in 1–2 working
 * days (HayPost YES for Yerevan, HayPost Sprint for the regions).
 */
const copy: Record<Locale, DeliveryCopy> = {
  hy: {
    title: "Անվճար առաքում ողջ Հայաստանում",
    carrier: "HayPost-ի միջոցով",
    routes: [
      { from: "Երևան", to: "Երևան", days: "1", unit: "աշխատանքային օր" },
      { from: "Երևան", to: "մարզեր", days: "1–2", unit: "աշխատանքային օր" },
    ],
    note: "Պատվերն ուղարկում ենք վճարումից հետո։",
  },
  ru: {
    title: "Бесплатная доставка по всей Армении",
    carrier: "через HayPost",
    routes: [
      { from: "Ереван", to: "Ереван", days: "1", unit: "рабочий день" },
      { from: "Ереван", to: "регионы", days: "1–2", unit: "рабочих дня" },
    ],
    note: "Отправляем заказ после оплаты.",
  },
  en: {
    title: "Free delivery across Armenia",
    carrier: "with HayPost",
    routes: [
      { from: "Yerevan", to: "Yerevan", days: "1", unit: "working day" },
      {
        from: "Yerevan",
        to: "other cities",
        days: "1–2",
        unit: "working days",
      },
    ],
    note: "We ship your order once it is paid.",
  },
};

@Component({
  selector: "app-delivery-banner",
  template: `
    @let text = content();
    <section
      class="delivery page-width"
      aria-labelledby="delivery-banner-title"
      data-testid="delivery-banner"
    >
      <div class="lead">
        <svg
          class="truck"
          viewBox="0 0 48 32"
          aria-hidden="true"
          focusable="false"
        >
          <path
            d="M2 5h27v18H2zM29 11h9l7 7v5H29z"
            fill="none"
            stroke="currentColor"
            stroke-width="2.4"
            stroke-linejoin="round"
          />
          <circle
            cx="11"
            cy="25"
            r="4"
            fill="#080809"
            stroke="currentColor"
            stroke-width="2.4"
          />
          <circle
            cx="37"
            cy="25"
            r="4"
            fill="#080809"
            stroke="currentColor"
            stroke-width="2.4"
          />
          <path d="M32 13h5l4 4h-9z" fill="currentColor" />
        </svg>
        <div>
          <h2 id="delivery-banner-title">{{ text.title }}</h2>
          <p class="carrier">{{ text.carrier }}</p>
        </div>
      </div>
      <ul class="routes">
        @for (route of text.routes; track route.to) {
          <li>
            <span class="route"
              >{{ route.from }} <span aria-hidden="true">→</span
              ><span class="sr-only"> – </span> {{ route.to }}</span
            >
            <span class="time"
              ><strong>{{ route.days }}</strong>
              <span class="unit">{{ route.unit }}</span></span
            >
          </li>
        }
      </ul>
      <p class="note">{{ text.note }}</p>
    </section>
  `,
  styles: `
    :host {
      display: block;
      background: #080809;
      color: #fff;
      border-top: 1px solid #1f1f23;
    }
    .delivery {
      display: grid;
      grid-template-columns: auto 1fr;
      grid-template-areas:
        "lead routes"
        "note note";
      align-items: center;
      gap: 12px 28px;
      padding-top: 18px;
      padding-bottom: 18px;
    }
    .lead {
      grid-area: lead;
      display: flex;
      align-items: center;
      gap: 14px;
    }
    .truck {
      flex: none;
      width: 48px;
      height: 32px;
      color: #ea3d49;
    }
    h2 {
      margin: 0;
      font-size: 1.15rem;
      font-weight: 800;
      line-height: 1.25;
    }
    .carrier {
      margin: 2px 0 0;
      color: #b9b9bf;
      font-size: 0.85rem;
      font-weight: 600;
    }
    .routes {
      grid-area: routes;
      display: flex;
      flex-wrap: wrap;
      justify-content: flex-end;
      gap: 10px;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    li {
      display: flex;
      flex-direction: column;
      gap: 2px;
      min-width: 0;
      padding: 10px 16px;
      border: 1px solid #2c2c31;
      border-radius: 12px;
      background: #141417;
    }
    .route {
      color: #c9c9ce;
      font-size: 0.82rem;
      font-weight: 600;
    }
    .time {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      gap: 0 6px;
    }
    strong {
      color: #fff;
      font-size: 1.2rem;
      font-weight: 800;
      line-height: 1.2;
    }
    .unit {
      color: #e3e3e6;
      font-size: 0.86rem;
      font-weight: 600;
    }
    .note {
      grid-area: note;
      margin: 0;
      color: #8f8f96;
      font-size: 0.78rem;
    }
    @media (max-width: 720px) {
      .delivery {
        grid-template-columns: 1fr;
        grid-template-areas:
          "lead"
          "routes"
          "note";
      }
      .routes {
        justify-content: stretch;
      }
      li {
        flex: 1 1 140px;
      }
      .time {
        flex-direction: column;
      }
    }
  `,
})
export class DeliveryBanner {
  private readonly i18n = inject(I18nService);
  readonly content = computed(() => copy[this.i18n.locale()]);
}
