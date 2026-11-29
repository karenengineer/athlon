import {
  TELEGRAM_USERNAME,
  VIBER_NUMBER,
  WHATSAPP_NUMBER,
} from "./social-links";

export type ChatChannel = "whatsapp" | "viber" | "telegram";

export interface ChatLink {
  channel: ChatChannel;
  href: string;
  /** i18n key for the accessible name. */
  labelKey: "chatWhatsapp" | "chatViber" | "chatTelegram";
  /** Custom-scheme apps (viber://) must not open a blank tab. */
  newTab: boolean;
}

export interface ChatContacts {
  whatsapp: string;
  viber: string;
  telegram: string;
}

const storeContacts: ChatContacts = {
  whatsapp: WHATSAPP_NUMBER,
  viber: VIBER_NUMBER,
  telegram: TELEGRAM_USERNAME,
};

function internationalDigits(value: string): string | null {
  const digits = value.replace(/\D/g, "");
  return /^[1-9]\d{7,14}$/.test(digits) ? digits : null;
}

/**
 * WhatsApp, Viber and Telegram links. A channel without a valid number or
 * username is left out rather than linking somewhere broken.
 */
export function chatLinks(contacts: ChatContacts = storeContacts): ChatLink[] {
  const links: ChatLink[] = [];
  const whatsapp = internationalDigits(contacts.whatsapp);
  if (whatsapp) {
    links.push({
      channel: "whatsapp",
      href: `https://wa.me/${whatsapp}`,
      labelKey: "chatWhatsapp",
      newTab: true,
    });
  }
  const viber = internationalDigits(contacts.viber);
  if (viber) {
    links.push({
      channel: "viber",
      href: `viber://chat?number=%2B${viber}`,
      labelKey: "chatViber",
      newTab: false,
    });
  }
  const telegram = contacts.telegram.replace(/^@/, "");
  if (/^[A-Za-z][A-Za-z0-9_]{4,31}$/.test(telegram)) {
    links.push({
      channel: "telegram",
      href: `https://t.me/${telegram}`,
      labelKey: "chatTelegram",
      newTab: true,
    });
  }
  return links;
}
