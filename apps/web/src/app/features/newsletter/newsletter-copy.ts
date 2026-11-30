import { Locale } from "../../core/i18n/i18n.service";

/** Discount news only: ATHLON sends no other newsletter. */
export const newsletterCopy: Record<
  Locale,
  {
    heading: string;
    intro: string;
    emailLabel: string;
    placeholder: string;
    submit: string;
    sending: string;
    consentBefore: string;
    consentLink: string;
    consentAfter: string;
    consentRequired: string;
    invalidEmail: string;
    success: string;
    error: string;
    checkoutOptIn: string;
    confirmedTitle: string;
    confirmedText: string;
    expiredTitle: string;
    expiredText: string;
    invalidTitle: string;
    invalidText: string;
    unsubscribedTitle: string;
    unsubscribedText: string;
    unsubscribeInvalidTitle: string;
    unsubscribeInvalidText: string;
    toCatalog: string;
  }
> = {
  hy: {
    heading: "Բաժանորդագրվեք մեր զեղչերի լուրերին",
    intro: "Առաջինը իմացեք ATHLON-ի զեղչերի և հատուկ առաջարկների մասին։",
    emailLabel: "Էլ. հասցե",
    placeholder: "name@example.com",
    submit: "Բաժանորդագրվել",
    sending: "Ուղարկվում է…",
    consentBefore: "Համաձայն եմ ստանալ ATHLON-ի զեղչերի լուրերը (",
    consentLink: "Գաղտնիության քաղաքականություն",
    consentAfter: ")։",
    consentRequired: "Նշեք համաձայնությունը՝ բաժանորդագրվելու համար։",
    invalidEmail: "Մուտքագրեք վավեր էլ. հասցե։",
    success:
      "Ստուգեք ձեր էլ. փոստը և հաստատեք բաժանորդագրությունը նամակի հղումով։",
    error: "Չհաջողվեց ուղարկել։ Փորձեք կրկին մի փոքր ուշ։",
    checkoutOptIn: "Ուղարկել ինձ զեղչերի լուրերը",
    confirmedTitle: "Բաժանորդագրությունը հաստատված է",
    confirmedText:
      "Շնորհակալություն։ Դուք կստանաք ATHLON-ի զեղչերի և հատուկ առաջարկների լուրերը։",
    expiredTitle: "Հղման ժամկետը լրացել է",
    expiredText:
      "Հաստատման հղումը վավեր է 7 օր։ Բաժանորդագրվեք կրկին՝ կայքի ներքևի ձևով։",
    invalidTitle: "Հղումն անվավեր է",
    invalidText:
      "Հնարավոր է՝ այն արդեն օգտագործվել է։ Եթե դեռ բաժանորդագրված չեք, բաժանորդագրվեք կրկին՝ կայքի ներքևի ձևով։",
    unsubscribedTitle: "Դուք ապաբաժանորդագրվել եք",
    unsubscribedText:
      "Դուք այլևս չեք ստանա ATHLON-ի զեղչերի լուրերը։ Կարող եք կրկին բաժանորդագրվել ցանկացած պահի։",
    unsubscribeInvalidTitle: "Հղումն անվավեր է",
    unsubscribeInvalidText:
      "Չհաջողվեց գտնել բաժանորդագրությունը։ Գրեք մեզ, և մենք կհեռացնենք ձեր հասցեն։",
    toCatalog: "Դիտել կատալոգը",
  },
  ru: {
    heading: "Подпишитесь на новости о скидках",
    intro: "Узнавайте первыми о скидках и специальных предложениях ATHLON.",
    emailLabel: "Электронная почта",
    placeholder: "name@example.com",
    submit: "Подписаться",
    sending: "Отправка…",
    consentBefore: "Я согласен получать новости о скидках ATHLON (",
    consentLink: "Политика конфиденциальности",
    consentAfter: ").",
    consentRequired: "Отметьте согласие, чтобы подписаться.",
    invalidEmail: "Введите корректный адрес почты.",
    success: "Проверьте почту и подтвердите подписку по ссылке в письме.",
    error: "Не удалось отправить. Попробуйте ещё раз немного позже.",
    checkoutOptIn: "Присылать мне новости о скидках",
    confirmedTitle: "Подписка подтверждена",
    confirmedText:
      "Спасибо! Вы будете получать новости о скидках и специальных предложениях ATHLON.",
    expiredTitle: "Срок действия ссылки истёк",
    expiredText:
      "Ссылка для подтверждения действует 7 дней. Подпишитесь ещё раз через форму внизу сайта.",
    invalidTitle: "Ссылка недействительна",
    invalidText:
      "Возможно, она уже использована. Если вы ещё не подписаны, подпишитесь снова через форму внизу сайта.",
    unsubscribedTitle: "Вы отписались",
    unsubscribedText:
      "Вы больше не будете получать новости о скидках ATHLON. Подписаться снова можно в любой момент.",
    unsubscribeInvalidTitle: "Ссылка недействительна",
    unsubscribeInvalidText:
      "Не удалось найти подписку. Напишите нам, и мы удалим ваш адрес.",
    toCatalog: "Перейти в каталог",
  },
  en: {
    heading: "Subscribe to our discount news",
    intro: "Be the first to hear about ATHLON discounts and special offers.",
    emailLabel: "Email",
    placeholder: "name@example.com",
    submit: "Subscribe",
    sending: "Sending…",
    consentBefore: "I agree to receive ATHLON discount news (",
    consentLink: "Privacy Policy",
    consentAfter: ").",
    consentRequired: "Tick the box to agree before subscribing.",
    invalidEmail: "Enter a valid email address.",
    success: "Check your email and confirm with the link we sent you.",
    error: "Could not send. Please try again a little later.",
    checkoutOptIn: "Send me discount news",
    confirmedTitle: "Subscription confirmed",
    confirmedText:
      "Thank you! You will receive news about ATHLON discounts and special offers.",
    expiredTitle: "This link has expired",
    expiredText:
      "Confirmation links are valid for 7 days. Subscribe again with the form at the bottom of the site.",
    invalidTitle: "This link is not valid",
    invalidText:
      "It may have been used already. If you are not subscribed yet, subscribe again with the form at the bottom of the site.",
    unsubscribedTitle: "You have unsubscribed",
    unsubscribedText:
      "You will no longer receive ATHLON discount news. You can subscribe again at any time.",
    unsubscribeInvalidTitle: "This link is not valid",
    unsubscribeInvalidText:
      "We could not find the subscription. Message us and we will remove your address.",
    toCatalog: "Browse the catalog",
  },
};
