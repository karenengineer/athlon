import { Component, inject } from "@angular/core";
import { AnalyticsService } from "../../core/analytics/analytics.service";
import { ConsentService } from "../../core/analytics/consent.service";
import { consentCopy } from "../../shared/consent-banner/consent-copy";
import { RouterLink } from "@angular/router";
import { ChatButtons } from "../../shared/chat-buttons/chat-buttons";
import { NewsletterForm } from "../../features/newsletter/newsletter-form";
import { I18nService } from "../../core/i18n/i18n.service";
import { businessDetails } from "../../core/business-details";
import {
  informationNavigation,
  informationPageIds,
} from "../../core/i18n/information-navigation";
import { guidesCopy } from "../../features/guides/guide-index";
import {
  FACEBOOK_PROFILE_URL,
  INSTAGRAM_PROFILE_URL,
} from "../../core/social-links";

@Component({
  selector: "app-footer",
  imports: [RouterLink, ChatButtons, NewsletterForm],
  template: `
    <footer>
      <div class="footer-newsletter">
        <app-newsletter-form />
      </div>
      <div>
        <strong>ATHLON</strong>
        <p>{{ i18n.t("footerText") }}</p>
        <address>
          <span>{{ business[i18n.locale()].seller }}</span>
          <span>{{ business[i18n.locale()].address }}</span>
          <span>{{ business[i18n.locale()].contactOnly }}</span>
        </address>
      </div>
      <a [routerLink]="['/', i18n.locale(), 'catalog']">{{
        i18n.t("catalog")
      }}</a>
      <a
        data-testid="footer-guides"
        [routerLink]="['/', i18n.locale(), 'guides']"
        >{{ guides[i18n.locale()].heading }}</a
      >
      <nav
        class="footer-information"
        [attr.aria-label]="information[i18n.locale()].label"
      >
        @for (page of informationPages; track page) {
          <a [routerLink]="['/', i18n.locale(), page]">{{
            information[i18n.locale()].pages[page]
          }}</a>
        }
        @if (analytics.configured()) {
          <button
            type="button"
            class="cookie-settings"
            data-testid="cookie-settings"
            (click)="consent.reopen()"
          >
            {{ consentCopy[i18n.locale()].settings }}
          </button>
        }
      </nav>
      <div class="footer-socials" aria-label="Social links">
        <a
          class="footer-social"
          data-testid="footer-social-link"
          data-social="instagram"
          aria-label="Instagram"
          [href]="instagramUrl"
          target="_blank"
          rel="noopener noreferrer"
        >
          <img src="/social/instagram.svg" width="36" height="36" alt="" />
        </a>
        <a
          class="footer-social"
          data-testid="footer-social-link"
          data-social="facebook"
          aria-label="Facebook"
          [href]="facebookUrl"
          target="_blank"
          rel="noopener noreferrer"
        >
          <img src="/social/facebook.svg" width="36" height="36" alt="" />
        </a>
        <app-chat-buttons />
      </div>
      <small>© {{ year }} ATHLON</small>
    </footer>
  `,
  styles: `
    footer {
      max-width: 1200px;
      margin: auto;
      min-height: 150px;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 24px 32px;
      padding: 32px 24px;
      color: #c5c5c8;
    }
    .footer-newsletter {
      flex: 1 1 100%;
      padding-bottom: 24px;
      border-bottom: 1px solid #2a2a2e;
    }
    strong {
      color: #fff;
      font-size: 1.25rem;
      font-style: italic;
    }
    p {
      margin: 7px 0 0;
      color: #a2a2a8;
    }
    address {
      max-width: 320px;
      display: grid;
      gap: 5px;
      margin-top: 14px;
      font-size: 0.875rem;
      font-style: normal;
      line-height: 1.5;
      overflow-wrap: anywhere;
    }
    a {
      margin-left: auto;
      color: #fff;
      font-weight: 700;
      text-decoration: none;
    }
    a:focus-visible {
      outline: 2px solid currentColor;
      outline-offset: 4px;
    }
    .footer-information {
      max-width: 360px;
      display: flex;
      flex-wrap: wrap;
      gap: 0 20px;
    }
    .footer-information .cookie-settings {
      min-height: 44px;
      padding: 10px 0;
      border: 0;
      color: inherit;
      background: none;
      font: inherit;
      font-size: 0.875rem;
      cursor: pointer;
    }
    .footer-information .cookie-settings:hover {
      color: #fff;
    }
    .footer-information a {
      min-height: 44px;
      display: inline-flex;
      align-items: center;
      margin-left: 0;
      padding-block: 10px;
      overflow-wrap: anywhere;
      font-size: 0.875rem;
    }
    .footer-socials {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .footer-social {
      width: 46px;
      height: 46px;
      min-width: 44px;
      min-height: 44px;
      display: grid;
      margin-left: 0;
      place-items: center;
      border-radius: 12px;
      background: transparent;
    }
    .footer-social img {
      width: 36px;
      height: 36px;
      border-radius: 12px;
    }
    small {
      color: #a2a2a8;
    }
    @media (max-width: 640px) {
      footer {
        align-items: flex-start;
        flex-direction: column;
        gap: 18px;
      }
      a {
        margin-left: 0;
      }
    }
  `,
})
export class Footer {
  readonly i18n = inject(I18nService);
  readonly instagramUrl = INSTAGRAM_PROFILE_URL;
  readonly facebookUrl = FACEBOOK_PROFILE_URL;
  readonly information = informationNavigation;
  readonly guides = guidesCopy;
  readonly business = businessDetails;
  readonly informationPages = informationPageIds;
  readonly analytics = inject(AnalyticsService);
  readonly consent = inject(ConsentService);
  readonly consentCopy = consentCopy;
  readonly year = new Date().getFullYear();
}
