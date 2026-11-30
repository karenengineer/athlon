export type NewsletterLocale = "hy" | "ru" | "en";

/** Store details shown in the footer of every newsletter email. */
export const STORE_NAME = "ATHLON";

export const newsletterEmailCopy = {
  hy: {
    confirmSubject: "Հաստատեք բաժանորդագրությունը ATHLON-ի զեղչերի լուրերին",
    confirmIntro:
      "Դուք խնդրել եք ստանալ ATHLON-ի զեղչերի և հատուկ առաջարկների մասին լուրերը։ Հաստատեք ձեր էլ. հասցեն՝ սեղմելով կոճակը։",
    confirmAction: "Հաստատել բաժանորդագրությունը",
    confirmNote:
      "Հղումը վավեր է 7 օր։ Եթե դուք չեք բաժանորդագրվել, պարզապես անտեսեք այս նամակը։",
    footer:
      "Դուք ստանում եք այս նամակը, քանի որ բաժանորդագրվել եք ATHLON-ի զեղչերի լուրերին։",
    unsubscribe: "Ապաբաժանորդագրվել",
    testPrefix: "[ՓՈՐՁ]",
  },
  ru: {
    confirmSubject: "Подтвердите подписку на новости о скидках ATHLON",
    confirmIntro:
      "Вы подписались на новости о скидках и специальных предложениях ATHLON. Подтвердите адрес, нажав на кнопку.",
    confirmAction: "Подтвердить подписку",
    confirmNote:
      "Ссылка действует 7 дней. Если вы не подписывались, просто проигнорируйте это письмо.",
    footer:
      "Вы получили это письмо, потому что подписались на новости о скидках ATHLON.",
    unsubscribe: "Отписаться",
    testPrefix: "[ТЕСТ]",
  },
  en: {
    confirmSubject: "Confirm your subscription to ATHLON discount news",
    confirmIntro:
      "You asked to receive news about ATHLON discounts and special offers. Confirm your email address with the button below.",
    confirmAction: "Confirm your subscription",
    confirmNote:
      "This link is valid for 7 days. If you did not subscribe, just ignore this email.",
    footer:
      "You are receiving this email because you subscribed to ATHLON discount news.",
    unsubscribe: "Unsubscribe",
    testPrefix: "[TEST]",
  },
} as const;
