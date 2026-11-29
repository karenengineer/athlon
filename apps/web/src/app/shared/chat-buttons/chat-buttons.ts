import { Component, inject, input } from "@angular/core";
import { chatLinks } from "../../core/chat-links";
import { I18nService } from "../../core/i18n/i18n.service";

/** Round WhatsApp / Viber / Telegram buttons for messaging the store. */
@Component({
  selector: "app-chat-buttons",
  template: `
    <span class="chat-buttons" [class.compact]="size() === 'small'">
      @for (link of links; track link.channel) {
        <a
          class="chat-button"
          [attr.data-chat]="link.channel"
          data-testid="chat-button"
          [href]="link.href"
          [attr.target]="link.newTab ? '_blank' : null"
          [attr.rel]="link.newTab ? 'noopener noreferrer' : null"
          [attr.aria-label]="i18n.t(link.labelKey)"
          [title]="i18n.t(link.labelKey)"
        >
          <img
            [src]="'/social/' + link.channel + '.svg'"
            [attr.width]="size() === 'small' ? 28 : 36"
            [attr.height]="size() === 'small' ? 28 : 36"
            alt=""
          />
        </a>
      }
    </span>
  `,
  styles: `
    .chat-buttons {
      display: inline-flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
      vertical-align: middle;
    }
    .compact {
      gap: 6px;
    }
    .chat-button {
      display: grid;
      place-items: center;
      border-radius: 8px;
      transition: transform 160ms ease;
    }
    .chat-button img {
      display: block;
      border-radius: 6px;
    }
    @media (hover: hover) {
      .chat-button:hover {
        transform: translateY(-2px);
      }
    }
    .chat-button:focus-visible {
      outline: 2px solid currentColor;
      outline-offset: 2px;
    }
  `,
})
export class ChatButtons {
  readonly i18n = inject(I18nService);
  readonly size = input<"small" | "normal">("normal");
  readonly links = chatLinks();
}
