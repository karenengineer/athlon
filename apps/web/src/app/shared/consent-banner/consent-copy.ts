import { Locale } from "../../core/i18n/i18n.service";

export const consentCopy: Record<
  Locale,
  {
    text: string;
    accept: string;
    decline: string;
    privacy: string;
    settings: string;
    label: string;
    marketing: string;
  }
> = {
  hy: {
    marketing:
      "Թույլատրել Meta Pixel-ին օգտագործել դիտումների և գնումների տվյալները գովազդի համար։",
    text: "Մենք օգտագործում ենք cookie-ներ՝ հասկանալու, թե ինչպես է օգտագործվում կայքը։",
    accept: "Ընդունել",
    decline: "Մերժել",
    privacy: "Գաղտնիության քաղաքականություն",
    settings: "Cookie-ների կարգավորումներ",
    label: "Cookie-ների համաձայնություն",
  },
  ru: {
    marketing:
      "Разрешить Meta Pixel использовать данные о просмотрах и покупках для рекламы.",
    text: "Мы используем cookie, чтобы понимать, как используется сайт.",
    accept: "Принять",
    decline: "Отклонить",
    privacy: "Политика конфиденциальности",
    settings: "Настройки cookie",
    label: "Согласие на cookie",
  },
  en: {
    marketing:
      "Allow Meta Pixel to use browsing and purchase activity for advertising.",
    text: "We use cookies to understand how the site is used.",
    accept: "Accept",
    decline: "Decline",
    privacy: "Privacy Policy",
    settings: "Cookie settings",
    label: "Cookie consent",
  },
};
