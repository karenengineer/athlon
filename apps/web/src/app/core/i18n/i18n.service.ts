import { Injectable, signal } from "@angular/core";

export const supportedLocales = ["hy", "ru", "en"] as const;
export type Locale = (typeof supportedLocales)[number];

type Copy = {
  paymentReturnChecking: string;
  paymentReturnPaidTitle: string;
  paymentReturnPaidText: string;
  paymentReturnFailedTitle: string;
  paymentReturnFailedText: string;
  paymentReturnPendingTitle: string;
  paymentReturnPendingText: string;
  paymentReturnErrorText: string;
  paymentReturnReference: string;
  paymentReturnBackToBasket: string;
  paymentReturnContinue: string;
  paymentReturnRecheck: string;
  livePaymentCheck: string;
  livePaymentRetry: string;
  livePaymentRetryReady: string;
  livePaymentNotFound: string;
  livePaymentBasketChanged: string;
  paymentSuccessTitle: string;
  paymentSuccessChecking: string;
  paymentSuccessMockMessage: string;
  paymentSuccessSandboxMessage: string;
  paymentSuccessAmount: string;
  paymentSuccessStatus: string;
  paymentSuccessSimulated: string;
  paymentSuccessBankConfirmed: string;
  paymentSuccessHome: string;
  paymentSuccessCleanupWarning: string;
  paymentSuccessUnverified: string;
  paymentSuccessPending: string;
  paymentSuccessRecheckUnverified: string;
  paymentSuccessMethod: string;
  paymentSuccessRecheck: string;
  announcement: string;
  home: string;
  catalog: string;
  nutrition: string;
  searchPlaceholder: string;
  search: string;
  searchSuggestions: string;
  searchShowingResultsFor: string;
  heroEyebrow: string;
  heroTitle: string;
  heroTrust: string;
  heroHeading: string;
  heroImageAlt: string;
  faqTitle: string;
  heroText: string;
  communityTitle: string;
  communityText: string;
  communityFollow: string;
  communityCreatineAlt: string;
  communityTrainingAlt: string;
  communityWheyAlt: string;
  explore: string;
  showcaseEyebrow: string;
  showcaseAccessories: string;
  showcaseCategoryLabel: string;
  showcaseTitle: string;
  viewAll: string;
  details: string;
  contactPrice: string;
  oldPrice: string;
  newPrice: string;
  loading: string;
  emptyTitle: string;
  emptyText: string;
  noResultsTitle: string;
  noResultsText: string;
  errorTitle: string;
  errorText: string;
  retry: string;
  filters: string;
  allBrands: string;
  allAvailability: string;
  allCategories: string;
  allProductTypes: string;
  priceFrom: string;
  priceTo: string;
  available: string;
  preorder: string;
  onRequest: string;
  unavailable: string;
  recommended: string;
  athlonChoice: string;
  bandsEyebrow: string;
  bandsTitle: string;
  bandsSubtitle: string;
  bandsViewAll: string;
  bandsUseStrength: string;
  bandsUseWarmUp: string;
  newest: string;
  priceAsc: string;
  priceDesc: string;
  apply: string;
  resetFilters: string;
  sortProducts: string;
  previous: string;
  next: string;
  characteristics: string;
  searchResults: string;
  productsFound: string;
  checkAvailability: string;
  bandOrderInstagram: string;
  bandOrderCall: string;
  relatedProducts: string;
  backToCatalog: string;
  notFoundTitle: string;
  notFoundText: string;
  footerText: string;
  basket: string;
  pwaInstallTitle: string;
  pwaInstallText: string;
  pwaInstallAction: string;
  pwaIosHint: string;
  pwaDismiss: string;
  ratingAria: string;
  chatPrompt: string;
  basketAdded: string;
  basketCheckout: string;
  basketFreeDelivery: string;
  chatWhatsapp: string;
  chatViber: string;
  chatTelegram: string;
  instagramDm: string;
  instagramDmLabel: string;
  pwaHowTo: string;
  pwaGuideTitle: string;
  pwaStepShareChrome: string;
  pwaStepShareSafari: string;
  pwaStepShareOther: string;
  pwaStepAdd: string;
  pwaGuideDone: string;
  pwaOffline: string;
  pwaUpdateAvailable: string;
  pwaReload: string;
  orderOffline: string;
  basketSuggestions: string;
  addToBasket: string;
  inBasket: string;
  quantity: string;
  remove: string;
  clearBasket: string;
  emptyBasket: string;
  continueShopping: string;
  orderCustomerName: string;
  orderCustomerEmail: string;
  orderCustomerPhone: string;
  orderDeliveryAddress: string;
  orderPaymentMethod: string;
  orderPayByCard: string;
  orderCardOnlyNote: string;
  orderAltPrefix: string;
  orderAltMiddle: string;
  orderAltSuffix: string;
  cardPaymentsUnavailable: string;
  orderPaymentPending: string;
  orderPaymentConfirmed: string;
  orderPaymentFailed: string;
  orderPaymentCancelled: string;
  orderPaymentExpired: string;
  orderPaymentTimeout: string;
  orderPlace: string;
  orderSending: string;
  orderSuccess: string;
  orderFailure: string;
  orderConflict: string;
  orderRequired: string;
  nameRequired: string;
  emailInvalid: string;
  phoneRequired: string;
  addressRequired: string;
  privacyConsentBefore: string;
  privacyConsentLink: string;
  privacyConsentAfter: string;
  privacyConsentRequired: string;
  basketTotal: string;
  paymentTestMockLabel: string;
  paymentSandboxLabel: string;
  paymentSandboxDescription: string;
  paymentSandboxAccessLabel: string;
  paymentSandboxAccessAction: string;
  paymentSandboxAccessError: string;
  paymentSandboxPending: string;
  paymentSandboxRecheck: string;
  paymentSandboxCancelAction: string;
  paymentSandboxCancelConfirm: string;
  paymentSandboxCancellationUnconfirmed: string;
  paymentSandboxSuccess: string;
  paymentSandboxStorageError: string;
  paymentTestNoCharge: string;
  paymentTestTitle: string;
  paymentTestDescription: string;
  paymentTestPending: string;
  paymentTestSuccess: string;
  paymentTestDeclined: string;
  paymentTestCancelled: string;
  paymentTestExpired: string;
  paymentTestError: string;
  paymentTestSuccessAction: string;
  paymentTestDeclineAction: string;
  paymentTestCancelAction: string;
  paymentTestTimeoutAction: string;
  paymentTestReturnSuccess: string;
  paymentTestReturnDeclined: string;
  paymentTestReturnCancelled: string;
  paymentTestReturnExpired: string;
};

const copy: Record<Locale, Copy> = {
  ru: {
    paymentReturnChecking: "Проверяем оплату в банке…",
    paymentReturnPaidTitle: "Оплата прошла",
    paymentReturnPaidText:
      "Банк подтвердил оплату. Мы отправили подтверждение на вашу почту, курьер свяжется с вами для доставки.",
    paymentReturnFailedTitle: "Оплата не завершена",
    paymentReturnFailedText:
      "Деньги не списаны или платёж отменён. Можно вернуться в корзину и попробовать оплатить снова.",
    paymentReturnPendingTitle: "Платёж ещё обрабатывается",
    paymentReturnPendingText:
      "Банк пока не подтвердил оплату. Это может занять несколько минут — страница обновится сама, а при подтверждении вы получите письмо.",
    paymentReturnErrorText:
      "Не удалось проверить статус оплаты. Попробуйте ещё раз через минуту.",
    paymentReturnReference: "Номер заказа",
    paymentReturnBackToBasket: "Вернуться в корзину",
    paymentReturnContinue: "Продолжить покупки",
    paymentReturnRecheck: "Проверить снова",
    livePaymentCheck: "Проверить статус платежа",
    livePaymentRetry: "Попробовать снова",
    livePaymentRetryReady:
      "Банк подтвердил, что платёж не прошёл. Вы можете попробовать снова.",
    livePaymentNotFound:
      "Платёж ещё не зарегистрирован. Можно повторно отправить этот заказ.",
    livePaymentBasketChanged:
      "Корзина изменилась после начала оплаты. Сначала проверьте статус платежа.",
    paymentSuccessRecheckUnverified:
      "Ранее тестовая оплата была подтверждена. Последнюю проверку завершить не удалось. Повторно платить не нужно.",
    paymentSuccessMethod: "Банковская карта",
    paymentSuccessRecheck: "Проверить статус",
    paymentSuccessTitle: "Тестовая оплата прошла успешно",
    paymentSuccessChecking: "Проверка оплаты",
    paymentSuccessMockMessage:
      "Успешная оплата смоделирована. Деньги не списаны. Реальный заказ не создан.",
    paymentSuccessSandboxMessage:
      "Это подтверждённый банком тестовый платёж. Реальный заказ не создан.",
    paymentSuccessAmount: "Тестовая сумма",
    paymentSuccessStatus: "Статус",
    paymentSuccessSimulated: "Успех смоделирован",
    paymentSuccessBankConfirmed: "Подтверждено банком · ТЕСТ",
    paymentSuccessHome: "На главную",
    paymentSuccessCleanupWarning:
      "Тестовая оплата подтверждена, но не удалось завершить очистку корзины или данных попытки оплаты. Проверьте статус ещё раз для завершения очистки. Повторно платить не нужно.",
    paymentSuccessUnverified:
      "Не удалось проверить статус оплаты. Проверьте статус ещё раз перед новой попыткой оплаты.",
    paymentSuccessPending:
      "Оплата ещё не подтверждена. Проверьте статус ещё раз перед новой попыткой оплаты.",
    announcement: "БЕСПЛАТНАЯ ДОСТАВКА ПО ВСЕЙ АРМЕНИИ · 041 44 88 55",
    home: "Главная",
    catalog: "Каталог",
    nutrition: "Спортивное питание",
    searchPlaceholder: "Найти…",
    search: "Найти",
    searchSuggestions: "Подсказки поиска",
    searchShowingResultsFor: "Показаны результаты по запросу",
    heroEyebrow: "ATHLON · SPORTS NUTRITION STORE",
    heroTitle: "Создай тело под стать своему духу",
    heroTrust: "Оригинальная продукция напрямую от производителя",
    heroHeading: "Спортивное питание в Армении",
    heroImageAlt: "Магазин спортивного питания ATHLON",
    faqTitle: "Частые вопросы",
    heroText: "Спортивное питание для ежедневного прогресса.",
    communityTitle: "Присоединяйся к ATHLON",
    communityText: "Тренировки, новинки и спортивные будни.",
    communityFollow: "Подписаться в Instagram",
    communityCreatineAlt: "Креатин TREC Creatine и шейкер в спортзале",
    communityTrainingAlt: "Спортсмен тренируется с гантелью",
    communityWheyAlt: "Шоколадный протеин TREC Whey 100 и шейкер",
    explore: "Смотреть товары",
    showcaseEyebrow: "Спортивное питание",
    showcaseAccessories: "Аксессуары",
    showcaseCategoryLabel: "Категории товаров",
    showcaseTitle: "Популярное сейчас",
    viewAll: "Все товары",
    details: "Подробнее",
    contactPrice: "Уточнить цену",
    oldPrice: "Старая цена",
    newPrice: "Новая цена",
    loading: "Загружаем товары…",
    emptyTitle: "Товары скоро появятся",
    emptyText: "Каталог обновляется. Загляните немного позже.",
    noResultsTitle: "Товары не найдены",
    noResultsText: "Попробуйте другой запрос или измените фильтры.",
    errorTitle: "Не удалось загрузить каталог",
    errorText: "Проверьте соединение и попробуйте ещё раз.",
    retry: "Повторить",
    filters: "Фильтры",
    allBrands: "Все бренды",
    allAvailability: "Любая доступность",
    allCategories: "Все категории",
    allProductTypes: "Все типы продуктов",
    priceFrom: "Цена от",
    priceTo: "Цена до",
    available: "В наличии",
    preorder: "Предзаказ",
    onRequest: "Под заказ",
    unavailable: "Нет в наличии",
    recommended: "Рекомендуемые",
    athlonChoice: "Выбор ATHLON",
    bandsEyebrow: "Аксессуары для тренировок",
    bandsTitle: "Дополни тренировку",
    bandsSubtitle: "Посмотри наши тренировочные резинки",
    bandsViewAll: "Все резинки",
    bandsUseStrength: "Для силовых тренировок",
    bandsUseWarmUp: "Для разминки",
    newest: "Новинки",
    priceAsc: "Сначала дешевле",
    priceDesc: "Сначала дороже",
    apply: "Применить",
    resetFilters: "Сбросить фильтры",
    sortProducts: "Сортировка",
    previous: "Назад",
    next: "Далее",
    characteristics: "Характеристики",
    searchResults: "Результаты поиска",
    productsFound: "товаров",
    checkAvailability: "Уточнить наличие",
    bandOrderInstagram: "Написать в Instagram для заказа",
    bandOrderCall: "или позвоните",
    relatedProducts: "Похожие товары",
    backToCatalog: "Вернуться в каталог",
    notFoundTitle: "Страница не найдена",
    notFoundText: "Возможно, ссылка устарела или страница была перемещена.",
    footerText: "Спортивное питание в Армении.",
    basket: "Корзина",
    pwaInstallTitle: "Установите приложение ATHLON",
    pwaInstallText: "Быстрый доступ к магазину с главного экрана.",
    pwaInstallAction: "Установить",
    pwaIosHint: "Нажмите «Поделиться», затем «На экран „Домой“».",
    pwaDismiss: "Закрыть",
    ratingAria: "Оценка {average} из 5, отзывов: {count}",
    chatPrompt: "Есть вопросы? Напишите нам",
    basketAdded: "Добавлено в корзину",
    basketCheckout: "Оформить заказ",
    basketFreeDelivery: "Бесплатная доставка по всей Армении",
    chatWhatsapp: "Написать в WhatsApp",
    chatViber: "Написать в Viber",
    chatTelegram: "Написать в Telegram",
    instagramDm: "Написать нам",
    instagramDmLabel: "Написать нам в Instagram",
    pwaHowTo: "Как?",
    pwaGuideTitle: "Добавьте ATHLON на экран «Домой»",
    pwaStepShareChrome: "Нажмите «Поделиться» в адресной строке вверху.",
    pwaStepShareSafari:
      "Нажмите «Поделиться» внизу экрана. В iOS 26 сначала нажмите •••.",
    pwaStepShareOther: "Откройте меню браузера и нажмите «Поделиться».",
    pwaStepAdd:
      "Прокрутите вниз, нажмите «На экран „Домой“», затем «Добавить».",
    pwaGuideDone: "Я добавил(а)",
    pwaOffline:
      "Нет подключения к интернету. Корзина сохранена — подключитесь, чтобы оформить заказ.",
    pwaUpdateAvailable: "Доступна новая версия сайта.",
    pwaReload: "Обновить",
    orderOffline: "Вы офлайн. Подключитесь к интернету, чтобы оформить заказ.",
    basketSuggestions: "Вам также может понравиться",
    addToBasket: "В корзину",
    inBasket: "В корзине",
    quantity: "Количество",
    remove: "Удалить",
    clearBasket: "Очистить корзину",
    emptyBasket: "Корзина пуста",
    continueShopping: "Продолжить покупки",
    orderCustomerName: "Имя и фамилия",
    orderCustomerEmail: "Электронная почта",
    orderCustomerPhone: "Номер телефона",
    orderDeliveryAddress: "Адрес доставки",
    orderPaymentMethod: "Способ оплаты",
    orderPayByCard: "Оплатить банковской картой сейчас",
    orderCardOnlyNote:
      "Оплата при оформлении заказа на защищённой странице банка. Заказ подтверждается после оплаты.",
    orderAltPrefix: "Также можно сделать заказ по телефону ",
    orderAltMiddle: " или написав нам в ",
    orderAltSuffix: ".",
    cardPaymentsUnavailable:
      "Онлайн-оплата временно недоступна. Чтобы сделать заказ, позвоните по номеру 041 44 88 55 или напишите нам в Instagram.",
    orderPaymentPending: "Открываем защищённую страницу оплаты банка…",
    orderPaymentConfirmed: "Оплата подтверждена.",
    orderPaymentFailed:
      "Оплата не прошла. Корзина сохранена — попробуйте ещё раз.",
    orderPaymentCancelled: "Оплата отменена. Корзина сохранена.",
    orderPaymentExpired: "Срок оплаты истёк. Корзина сохранена.",
    orderPaymentTimeout:
      "Статус оплаты пока не подтверждён. Корзина сохранена.",
    orderPlace: "Оформить заказ",
    orderSending: "Отправляем…",
    orderSuccess: "Ваш заказ зарегистрирован.",
    orderFailure: "Не удалось отправить заказ. Попробуйте ещё раз.",
    orderConflict:
      "Цена или наличие товара изменились. Проверьте корзину и повторите попытку.",
    orderRequired: "Укажите имя, корректный email, телефон и адрес доставки.",
    nameRequired: "Укажите имя и фамилию.",
    emailInvalid: "Укажите корректный адрес электронной почты.",
    phoneRequired: "Укажите номер телефона.",
    addressRequired: "Укажите адрес доставки.",
    privacyConsentBefore: "Я прочитал(а) и принимаю ",
    privacyConsentLink: "политику конфиденциальности",
    privacyConsentAfter: ".",
    privacyConsentRequired:
      "Чтобы продолжить, примите политику конфиденциальности.",
    basketTotal: "Итого",
    paymentTestMockLabel: "ТЕСТ / МАКЕТ",
    paymentSandboxLabel: "ТЕСТ AMERIABANK",
    paymentSandboxStorageError:
      "Браузер не может безопасно сохранить попытку оплаты. Остановите тест и проверьте предыдущую попытку перед повтором.",
    paymentSandboxDescription:
      "Одноэтапная оплата в тестовой среде банка: только 10 AMD, независимо от суммы корзины. Введите тестовую карту на странице банка. Реальный заказ не создаётся, корзина сохраняется.",
    paymentSandboxAccessLabel: "Код доступа к тесту (не пароль банка)",
    paymentSandboxAccessAction: "Открыть тест оплаты",
    paymentSandboxAccessError:
      "Не удалось открыть доступ. Проверьте код и повторите.",
    paymentSandboxPending:
      "Банк ещё не подтвердил оплату. Проверьте статус повторно; корзина сохранена.",
    paymentSandboxRecheck: "Проверить статус в банке",
    paymentSandboxCancelAction: "Отменить тестовый платёж",
    paymentSandboxCancelConfirm: "Отменить этот тестовый платёж в Ameriabank?",
    paymentSandboxCancellationUnconfirmed:
      "Отмена ещё не подтверждена. Проверьте статус в банке.",
    paymentSandboxSuccess:
      "Оплата подтверждена Ameriabank в тестовой среде. Реальный заказ не создан, корзина сохранена.",
    paymentTestNoCharge:
      "Тестовая симуляция: карта не списывается, заказ не создаётся.",
    paymentTestTitle: "Тест оплаты картой",
    paymentTestDescription: "Проверьте тестовый сценарий оплаты",
    paymentTestPending: "Ожидает результата тестовой симуляции.",
    paymentTestSuccess:
      "Симуляция оплаты завершилась успешно. Заказ не создан.",
    paymentTestDeclined: "Симуляция отказа оплаты. Заказ не создан.",
    paymentTestCancelled: "Симуляция отмены оплаты. Заказ не создан.",
    paymentTestExpired: "Симуляция истечения времени оплаты. Заказ не создан.",
    paymentTestError:
      "Не удалось загрузить тестовую сессию. Проверьте доступ и повторите.",
    paymentTestSuccessAction: "Симулировать успех",
    paymentTestDeclineAction: "Симулировать отказ",
    paymentTestCancelAction: "Симулировать отмену",
    paymentTestTimeoutAction: "Симулировать тайм-аут",
    paymentTestReturnSuccess:
      "Симуляция оплаты успешна. Заказ не создан, корзина сохранена.",
    paymentTestReturnDeclined:
      "Симуляция отказа. Заказ не создан, корзина сохранена.",
    paymentTestReturnCancelled:
      "Симуляция отмены. Заказ не создан, корзина сохранена.",
    paymentTestReturnExpired:
      "Симуляция тайм-аута. Заказ не создан, корзина сохранена.",
  },
  hy: {
    paymentReturnChecking: "Ստուգում ենք վճարումը բանկում…",
    paymentReturnPaidTitle: "Վճարումը հաջողվեց",
    paymentReturnPaidText:
      "Բանկը հաստատեց վճարումը։ Հաստատումը ուղարկել ենք ձեր էլ. փոստին, առաքիչը կկապվի ձեզ հետ։",
    paymentReturnFailedTitle: "Վճարումը չի ավարտվել",
    paymentReturnFailedText:
      "Գումարը չի գանձվել կամ վճարումը չեղարկվել է։ Կարող եք վերադառնալ զամբյուղ և կրկին փորձել վճարել։",
    paymentReturnPendingTitle: "Վճարումը դեռ մշակվում է",
    paymentReturnPendingText:
      "Բանկը դեռ չի հաստատել վճարումը։ Դա կարող է տևել մի քանի րոպե․ էջը կթարմացվի ինքնաշխատ, իսկ հաստատվելու դեպքում կստանաք նամակ։",
    paymentReturnErrorText:
      "Չհաջողվեց ստուգել վճարման կարգավիճակը։ Փորձեք կրկին մեկ րոպեից։",
    paymentReturnReference: "Պատվերի համար",
    paymentReturnBackToBasket: "Վերադառնալ զամբյուղ",
    paymentReturnContinue: "Շարունակել գնումները",
    paymentReturnRecheck: "Ստուգել կրկին",
    livePaymentCheck: "Ստուգել վճարման կարգավիճակը",
    livePaymentRetry: "Փորձել կրկին",
    livePaymentRetryReady:
      "Բանկը հաստատեց, որ վճարումը չի կատարվել։ Կարող եք կրկին փորձել։",
    livePaymentNotFound:
      "Վճարումը դեռ չի գրանցվել։ Կարող եք կրկին ուղարկել այս պատվերը։",
    livePaymentBasketChanged:
      "Զամբյուղը փոխվել է վճարումը սկսելուց հետո։ Նախ ստուգեք վճարման կարգավիճակը։",
    paymentSuccessRecheckUnverified:
      "Թեստային վճարումը նախկինում հաստատվել է։ Վերջին ստուգումը չհաջողվեց ավարտել։ Կրկին մի վճարեք։",
    paymentSuccessMethod: "Բանկային քարտ",
    paymentSuccessRecheck: "Ստուգել կարգավիճակը",
    paymentSuccessTitle: "Թեստային վճարումը հաջողվեց",
    paymentSuccessChecking: "Վճարման ստուգում",
    paymentSuccessMockMessage:
      "Հաջող վճարումը մոդելավորվել է։ Քարտից գումար չի գանձվել։ Իրական պատվեր չի ստեղծվել։",
    paymentSuccessSandboxMessage:
      "Սա բանկի հաստատած թեստային վճարում է։ Իրական պատվեր չի ստեղծվել։",
    paymentSuccessAmount: "Թեստային գումար",
    paymentSuccessStatus: "Կարգավիճակ",
    paymentSuccessSimulated: "Մոդելավորված հաջողություն",
    paymentSuccessBankConfirmed: "Բանկի կողմից հաստատված · ԹԵՍՏ",
    paymentSuccessHome: "Վերադառնալ գլխավոր",
    paymentSuccessCleanupWarning:
      "Թեստային վճարումը հաստատված է, սակայն զամբյուղի կամ վճարման փորձի տվյալների մաքրումը չհաջողվեց ավարտել։ Կրկին ստուգեք կարգավիճակը՝ մաքրումն ավարտելու համար։ Կրկին մի վճարեք։",
    paymentSuccessUnverified:
      "Չհաջողվեց ստուգել վճարման կարգավիճակը։ Կրկին ստուգեք այն՝ նախքան նոր վճարման փորձը։",
    paymentSuccessPending:
      "Վճարումը դեռ հաստատված չէ։ Կրկին ստուգեք կարգավիճակը՝ նախքան նոր վճարման փորձը։",
    announcement: "ԱՆՎՃԱՐ ԱՌԱՔՈՒՄ ՈՂՋ ՀԱՅԱՍՏԱՆՈՒՄ · 041 44 88 55",
    home: "Գլխավոր",
    catalog: "Կատալոգ",
    nutrition: "Սպորտային սնունդ",
    searchPlaceholder: "Որոնել…",
    search: "Որոնել",
    searchSuggestions: "Որոնման առաջարկներ",
    searchShowingResultsFor: "Ցուցադրվում են արդյունքներ հետևյալ հարցման համար",
    heroEyebrow: "ATHLON · ՍՊՈՐՏԱՅԻՆ ՍՆՆԴԻ ՕՆԼԱՅՆ ԽԱՆՈՒԹ",
    heroTitle: "Կառուցիր մարմինդ հոգուդ համապատասխան",
    heroTrust: "Օրիգինալ ապրանք միայն արտադրողից",
    heroHeading: "Սպորտային սնունդ Հայաստանում",
    heroImageAlt: "ATHLON սպորտային սննդի խանութ",
    faqTitle: "Հաճախ տրվող հարցեր",
    heroText: "Սպորտային սնունդ ամենօրյա առաջընթացի համար։",
    communityTitle: "Միացիր ATHLON-ին",
    communityText: "Մարզումներ, նորություններ և սպորտային առօրյա։",
    communityFollow: "Հետևել Instagram-ում",
    communityCreatineAlt: "TREC Creatine կրեատին և շեյքեր մարզասրահում",
    communityTrainingAlt: "Մարզիկը մարզվում է համրով",
    communityWheyAlt: "Շոկոլադե TREC Whey 100 պրոտեին և շեյքեր",
    explore: "Դիտել ապրանքները",
    showcaseEyebrow: "Սպորտային սնունդ",
    showcaseAccessories: "Աքսեսուարներ",
    showcaseCategoryLabel: "Ապրանքների բաժիններ",
    showcaseTitle: "Պահանջված ապրանքներ",
    viewAll: "Տեսնել բոլոր ապրանքները",
    details: "Մանրամասն",
    contactPrice: "Ճշտել գինը",
    oldPrice: "Հին գին",
    newPrice: "Նոր գին",
    loading: "Բեռնում ենք ապրանքները…",
    emptyTitle: "Ապրանքները շուտով կլինեն",
    emptyText: "Կատալոգը թարմացվում է։ Այցելեք մի փոքր ուշ։",
    noResultsTitle: "Ապրանքներ չեն գտնվել",
    noResultsText: "Փորձեք այլ որոնում կամ փոխեք ֆիլտրերը։",
    errorTitle: "Չհաջողվեց բեռնել կատալոգը",
    errorText: "Ստուգեք կապը և կրկին փորձեք։",
    retry: "Կրկնել",
    filters: "Ֆիլտրեր",
    allBrands: "Բոլոր ապրանքանիշերը",
    allAvailability: "Ցանկացած հասանելիություն",
    allCategories: "Բոլոր կատեգորիաները",
    allProductTypes: "Բոլոր տեսակները",
    priceFrom: "Գինը՝ սկսած",
    priceTo: "Գինը՝ մինչև",
    available: "Առկա է",
    preorder: "Նախնական պատվեր",
    onRequest: "Պատվերով",
    unavailable: "Առկա չէ",
    recommended: "Առաջարկվող",
    athlonChoice: "ATHLON-ի ընտրություն",
    bandsEyebrow: "Մարզման աքսեսուարներ",
    bandsTitle: "Լրացրու մարզումդ",
    bandsSubtitle: "Բացահայտիր մեր մարզման ժապավենները",
    bandsViewAll: "Դիտել բոլոր ժապավենները",
    bandsUseStrength: "Ուժային մարզումների համար",
    bandsUseWarmUp: "Տաքացման համար",
    newest: "Նորույթներ",
    priceAsc: "Գինը՝ ցածրից",
    priceDesc: "Գինը՝ բարձրից",
    apply: "Կիրառել",
    resetFilters: "Մաքրել ֆիլտրերը",
    sortProducts: "Դասավորել",
    previous: "Հետ",
    next: "Առաջ",
    characteristics: "Բնութագրեր",
    searchResults: "Որոնման արդյունքներ",
    productsFound: "ապրանք",
    checkAvailability: "Ճշտել առկայությունը",
    bandOrderInstagram: "Գրել Instagram‑ում՝ պատվիրելու համար",
    bandOrderCall: "կամ զանգահարեք",
    relatedProducts: "Նմանատիպ ապրանքներ",
    backToCatalog: "Վերադառնալ կատալոգ",
    notFoundTitle: "Էջը չի գտնվել",
    notFoundText: "Հնարավոր է՝ հղումը հին է, կամ էջը տեղափոխվել է։",
    footerText: "Սպորտային սնունդ Հայաստանում։",
    basket: "Զամբյուղ",
    pwaInstallTitle: "Տեղադրեք ATHLON հավելվածը",
    pwaInstallText: "Արագ մուտք խանութ՝ անմիջապես գլխավոր էկրանից։",
    pwaInstallAction: "Տեղադրել",
    pwaIosHint: "Սեղմեք «Կիսվել», ապա՝ «Ավելացնել գլխավոր էկրանին»։",
    pwaDismiss: "Փակել",
    ratingAria: "Գնահատական՝ {average} 5-ից, կարծիքներ՝ {count}",
    chatPrompt: "Հարցե՞ր ունեք։ Գրեք մեզ",
    basketAdded: "Ավելացվեց զամբյուղ",
    basketCheckout: "Ձևակերպել պատվերը",
    basketFreeDelivery: "Անվճար առաքում ողջ Հայաստանում",
    chatWhatsapp: "Գրել WhatsApp-ով",
    chatViber: "Գրել Viber-ով",
    chatTelegram: "Գրել Telegram-ով",
    instagramDm: "Գրել մեզ",
    instagramDmLabel: "Գրել մեզ Instagram-ով",
    pwaHowTo: "Ինչպե՞ս",
    pwaGuideTitle: "Ավելացրեք ATHLON-ը գլխավոր էկրանին",
    pwaStepShareChrome:
      "Սեղմեք «Share» (Կիսվել) կոճակը վերևում՝ հասցեի տողում։",
    pwaStepShareSafari:
      "Սեղմեք «Share» (Կիսվել) կոճակը էկրանի ներքևում։ iOS 26-ում նախ սեղմեք •••։",
    pwaStepShareOther: "Բացեք բրաուզերի ընտրացանկը և սեղմեք «Share» (Կիսվել)։",
    pwaStepAdd:
      "Թերթեք ներքև, սեղմեք «Add to Home Screen» (Ավելացնել գլխավոր էկրանին), ապա՝ «Add»։",
    pwaGuideDone: "Ավելացրի",
    pwaOffline:
      "Ինտերնետ կապ չկա։ Զամբյուղը պահպանված է․ միացեք՝ պատվերը ձևակերպելու համար։",
    pwaUpdateAvailable: "Կայքի նոր տարբերակը հասանելի է։",
    pwaReload: "Թարմացնել",
    orderOffline:
      "Դուք անցանց եք։ Միացեք ինտերնետին՝ պատվերը ձևակերպելու համար։",
    basketSuggestions: "Ձեզ կարող է հետաքրքրել",
    addToBasket: "Ավելացնել",
    inBasket: "Զամբյուղում",
    quantity: "Քանակ",
    remove: "Հեռացնել",
    clearBasket: "Մաքրել զամբյուղը",
    emptyBasket: "Զամբյուղը դատարկ է",
    continueShopping: "Շարունակել գնումները",
    orderCustomerName: "Անուն Ազգանուն",
    orderCustomerEmail: "Էլ. փոստ",
    orderCustomerPhone: "Հեռախոսահամար",
    orderDeliveryAddress: "Առաքման հասցե",
    orderPaymentMethod: "Վճարման եղանակը",
    orderPayByCard: "Վճարել բանկային քարտով հիմա",
    orderCardOnlyNote:
      "Վճարումը կատարվում է պատվերը ձևակերպելիս՝ բանկի անվտանգ էջում։ Պատվերը հաստատվում է վճարումից հետո։",
    orderAltPrefix: "Կարող եք նաև պատվիրել՝ զանգահարելով ",
    orderAltMiddle: " հեռախոսահամարով կամ գրելով մեզ ",
    orderAltSuffix: "-ում։",
    cardPaymentsUnavailable:
      "Առցանց վճարումը ժամանակավորապես հասանելի չէ։ Պատվիրելու համար զանգահարեք 041 44 88 55 հեռախոսահամարով կամ գրեք մեզ Instagram-ում։",
    orderPaymentPending: "Բացում ենք բանկի անվտանգ վճարման էջը…",
    orderPaymentConfirmed: "Վճարումը հաստատվել է։",
    orderPaymentFailed:
      "Վճարումը չկատարվեց։ Զամբյուղը պահպանված է․ կրկին փորձեք։",
    orderPaymentCancelled: "Վճարումը չեղարկվել է։ Զամբյուղը պահպանված է։",
    orderPaymentExpired: "Վճարման ժամկետը լրացել է։ Զամբյուղը պահպանված է։",
    orderPaymentTimeout:
      "Վճարման կարգավիճակը դեռ հաստատված չէ։ Զամբյուղը պահպանված է։",
    orderPlace: "Պատվիրել",
    orderSending: "Ուղարկվում է…",
    orderSuccess: "Ձեր պատվերը գրանցված է",
    orderFailure: "Չհաջողվեց ուղարկել պատվերը։ Խնդրում ենք կրկին փորձել։",
    orderConflict:
      "Ապրանքի գինը կամ առկայությունը փոխվել է։ Ստուգեք զամբյուղը և կրկին փորձեք։",
    orderRequired:
      "Լրացրեք անունը, ճիշտ էլ. փոստը, հեռախոսահամարը և առաքման հասցեն։",
    nameRequired: "Մուտքագրեք անունն ու ազգանունը։",
    emailInvalid: "Մուտքագրեք ճիշտ էլ. փոստի հասցե։",
    phoneRequired: "Մուտքագրեք հեռախոսահամարը։",
    addressRequired: "Մուտքագրեք առաքման հասցեն։",
    privacyConsentBefore: "Կարդացել և ընդունում եմ ",
    privacyConsentLink: "գաղտնիության քաղաքականությունը",
    privacyConsentAfter: "։",
    privacyConsentRequired:
      "Շարունակելու համար ընդունեք գաղտնիության քաղաքականությունը։",
    basketTotal: "Ընդամենը",
    paymentTestMockLabel: "ԹԵՍՏ / ՄԱԿԵՏ",
    paymentSandboxLabel: "ԱՄԵՐԻԱԲԱՆԿԻ ԹԵՍՏ",
    paymentSandboxStorageError:
      "Դիտարկիչը չի կարող անվտանգ պահպանել վճարման փորձը։ Դադարեցրեք թեստը և ստուգեք նախորդ փորձը՝ կրկին փորձելուց առաջ։",
    paymentSandboxDescription:
      "Բանկի թեստային միջավայրում միափուլ վճարում՝ միայն 10 դրամ՝ անկախ զամբյուղի գումարից։ Թեստային քարտը մուտքագրեք բանկի էջում։ Իրական պատվեր չի ստեղծվում, զամբյուղը պահպանվում է։",
    paymentSandboxAccessLabel: "Թեստի մուտքի կոդ (ոչ բանկի գաղտնաբառը)",
    paymentSandboxAccessAction: "Բացել վճարման թեստը",
    paymentSandboxAccessError: "Մուտքը չհաջողվեց։ Ստուգեք կոդը և կրկին փորձեք։",
    paymentSandboxPending:
      "Բանկը դեռ չի հաստատել վճարումը։ Կրկին ստուգեք կարգավիճակը․ զամբյուղը պահպանված է։",
    paymentSandboxRecheck: "Ստուգել կարգավիճակը բանկում",
    paymentSandboxCancelAction: "Չեղարկել թեստային վճարումը",
    paymentSandboxCancelConfirm:
      "Չեղարկե՞լ այս թեստային վճարումն Ամերիաբանկում։",
    paymentSandboxCancellationUnconfirmed:
      "Չեղարկումը դեռ չի հաստատվել։ Ստուգեք կարգավիճակը բանկում։",
    paymentSandboxSuccess:
      "Ամերիաբանկը հաստատել է վճարումը թեստային միջավայրում։ Իրական պատվեր չի ստեղծվել, զամբյուղը պահպանված է։",
    paymentTestNoCharge:
      "Թեստային սիմուլյացիա․ քարտից գումար չի գանձվում, պատվեր չի ստեղծվում։",
    paymentTestTitle: "Քարտով վճարման թեստ",
    paymentTestDescription: "Ստուգեք վճարման փորձնական սցենարը",
    paymentTestPending: "Սպասում է փորձնական սիմուլյացիայի արդյունքին։",
    paymentTestSuccess: "Վճարման սիմուլյացիան հաջողվեց։ Պատվեր չի ստեղծվել։",
    paymentTestDeclined: "Վճարման մերժման սիմուլյացիա։ Պատվեր չի ստեղծվել։",
    paymentTestCancelled: "Վճարման չեղարկման սիմուլյացիա։ Պատվեր չի ստեղծվել։",
    paymentTestExpired:
      "Վճարման ժամկետի ավարտի սիմուլյացիա։ Պատվեր չի ստեղծվել։",
    paymentTestError:
      "Չհաջողվեց բեռնել թեստային նիստը։ Ստուգեք հասանելիությունը և կրկին փորձեք։",
    paymentTestSuccessAction: "Սիմուլացնել հաջող վճարումը",
    paymentTestDeclineAction: "Սիմուլացնել մերժումը",
    paymentTestCancelAction: "Սիմուլացնել չեղարկումը",
    paymentTestTimeoutAction: "Սիմուլացնել ժամանակի ավարտը",
    paymentTestReturnSuccess:
      "Վճարման սիմուլյացիան հաջողվեց։ Պատվեր չի ստեղծվել, զամբյուղը պահպանված է։",
    paymentTestReturnDeclined:
      "Մերժման սիմուլյացիա։ Պատվեր չի ստեղծվել, զամբյուղը պահպանված է։",
    paymentTestReturnCancelled:
      "Չեղարկման սիմուլյացիա։ Պատվեր չի ստեղծվել, զամբյուղը պահպանված է։",
    paymentTestReturnExpired:
      "Ժամանակի ավարտի սիմուլյացիա։ Պատվեր չի ստեղծվել, զամբյուղը պահպանված է։",
  },
  en: {
    paymentReturnChecking: "Checking your payment with the bank…",
    paymentReturnPaidTitle: "Payment complete",
    paymentReturnPaidText:
      "The bank confirmed your payment. We emailed you a confirmation, and the courier will contact you about delivery.",
    paymentReturnFailedTitle: "Payment not completed",
    paymentReturnFailedText:
      "No money was taken or the payment was cancelled. You can go back to the basket and try paying again.",
    paymentReturnPendingTitle: "Payment still processing",
    paymentReturnPendingText:
      "The bank has not confirmed the payment yet. This can take a few minutes; this page updates by itself and you will get an email once it is confirmed.",
    paymentReturnErrorText:
      "We could not check the payment status. Please try again in a minute.",
    paymentReturnReference: "Order reference",
    paymentReturnBackToBasket: "Back to basket",
    paymentReturnContinue: "Continue shopping",
    paymentReturnRecheck: "Check again",
    livePaymentCheck: "Check payment status",
    livePaymentRetry: "Try again",
    livePaymentRetryReady:
      "The bank confirmed the payment did not go through. You can try again.",
    livePaymentNotFound:
      "No payment is recorded yet. You can submit this checkout again.",
    livePaymentBasketChanged:
      "Your basket changed after the payment started. Check the payment status first.",
    paymentSuccessRecheckUnverified:
      "Test payment was previously confirmed. The latest check could not be verified. Do not pay again.",
    paymentSuccessMethod: "Bank card",
    paymentSuccessRecheck: "Recheck status",
    paymentSuccessTitle: "Test payment successful",
    paymentSuccessChecking: "Checking payment",
    paymentSuccessMockMessage:
      "Payment success was simulated. No card was charged. No real order was created.",
    paymentSuccessSandboxMessage:
      "This is a bank-confirmed sandbox payment. No real order was created.",
    paymentSuccessAmount: "Test amount",
    paymentSuccessStatus: "Status",
    paymentSuccessSimulated: "Simulated success",
    paymentSuccessBankConfirmed: "Confirmed by the bank · TEST",
    paymentSuccessHome: "Back to home",
    paymentSuccessCleanupWarning:
      "Test payment is confirmed, but basket or checkout-attempt cleanup could not be completed. Recheck status to retry local cleanup. Do not pay again.",
    paymentSuccessUnverified:
      "We could not verify payment status. Recheck status before attempting another payment.",
    paymentSuccessPending:
      "Payment is not confirmed yet. Recheck status before attempting another payment.",
    announcement: "FREE DELIVERY THROUGHOUT ARMENIA · 041 44 88 55",
    home: "Home",
    catalog: "Catalog",
    nutrition: "Sports nutrition",
    searchPlaceholder: "Search…",
    search: "Search",
    searchSuggestions: "Search suggestions",
    searchShowingResultsFor: "Showing results for",
    heroEyebrow: "ATHLON · SPORTS NUTRITION STORE",
    heroTitle: "Build a body to match your spirit",
    heroTrust: "Original products directly from the manufacturer",
    heroHeading: "Sports nutrition in Armenia",
    heroImageAlt: "ATHLON sports nutrition store",
    faqTitle: "Frequently asked questions",
    heroText: "Sports nutrition for everyday progress.",
    communityTitle: "Join ATHLON",
    communityText: "Training, new arrivals and everyday sport.",
    communityFollow: "Follow on Instagram",
    communityCreatineAlt: "TREC Creatine and shaker in the gym",
    communityTrainingAlt: "Athlete training with a dumbbell",
    communityWheyAlt: "Chocolate TREC Whey 100 protein and shaker",
    explore: "Explore products",
    showcaseEyebrow: "Sports nutrition",
    showcaseAccessories: "Accessories",
    showcaseCategoryLabel: "Product categories",
    showcaseTitle: "Popular right now",
    viewAll: "See all products",
    details: "Details",
    contactPrice: "Ask for price",
    oldPrice: "Old price",
    newPrice: "New price",
    loading: "Loading products…",
    emptyTitle: "Products are coming soon",
    emptyText: "The catalog is being updated. Please check again later.",
    noResultsTitle: "No products found",
    noResultsText: "Try a different search or adjust the filters.",
    errorTitle: "Could not load the catalog",
    errorText: "Check your connection and try again.",
    retry: "Try again",
    filters: "Filters",
    allBrands: "All brands",
    allAvailability: "Any availability",
    allCategories: "All categories",
    allProductTypes: "All product types",
    priceFrom: "Price from",
    priceTo: "Price to",
    available: "In stock",
    preorder: "Preorder",
    onRequest: "On request",
    unavailable: "Out of stock",
    recommended: "Recommended",
    athlonChoice: "ATHLON’s choice",
    bandsEyebrow: "Training accessories",
    bandsTitle: "Complete your workout",
    bandsSubtitle: "Explore our training bands",
    bandsViewAll: "View all bands",
    bandsUseStrength: "For strength training",
    bandsUseWarmUp: "For warm-ups",
    newest: "Newest",
    priceAsc: "Lowest price",
    priceDesc: "Highest price",
    apply: "Apply",
    resetFilters: "Clear filters",
    sortProducts: "Sort by",
    previous: "Previous",
    next: "Next",
    characteristics: "Characteristics",
    searchResults: "Search results",
    productsFound: "products",
    checkAvailability: "Check availability",
    bandOrderInstagram: "Write to Instagram for ordering",
    bandOrderCall: "or call",
    relatedProducts: "Related products",
    backToCatalog: "Back to catalog",
    notFoundTitle: "Page not found",
    notFoundText: "The link may be outdated or the page may have moved.",
    footerText: "Sports nutrition in Armenia.",
    basket: "Basket",
    pwaInstallTitle: "Install the ATHLON app",
    pwaInstallText: "Open the store straight from your home screen.",
    pwaInstallAction: "Install",
    pwaIosHint: "Tap Share, then “Add to Home Screen”.",
    pwaDismiss: "Close",
    ratingAria: "Rated {average} out of 5, {count} reviews",
    chatPrompt: "Questions? Message us",
    basketAdded: "Added to basket",
    basketCheckout: "Checkout",
    basketFreeDelivery: "Free delivery throughout Armenia",
    chatWhatsapp: "Message us on WhatsApp",
    chatViber: "Message us on Viber",
    chatTelegram: "Message us on Telegram",
    instagramDm: "Message us",
    instagramDmLabel: "Message us on Instagram",
    pwaHowTo: "How?",
    pwaGuideTitle: "Add ATHLON to your Home Screen",
    pwaStepShareChrome: "Tap Share in the address bar at the top.",
    pwaStepShareSafari:
      "Tap Share at the bottom of the screen. On iOS 26, tap ••• first.",
    pwaStepShareOther: "Open the browser menu and tap Share.",
    pwaStepAdd: "Scroll down, tap “Add to Home Screen”, then “Add”.",
    pwaGuideDone: "I've added it",
    pwaOffline:
      "You're offline. Your basket is saved — reconnect to place your order.",
    pwaUpdateAvailable: "A new version of the site is available.",
    pwaReload: "Reload",
    orderOffline:
      "You're offline. Connect to the internet to place your order.",
    basketSuggestions: "You may also like",
    addToBasket: "Add to basket",
    inBasket: "In basket",
    quantity: "Quantity",
    remove: "Remove",
    clearBasket: "Clear basket",
    emptyBasket: "Basket is empty",
    continueShopping: "Continue shopping",
    orderCustomerName: "Full name",
    orderCustomerEmail: "Email address",
    orderCustomerPhone: "Phone number",
    orderDeliveryAddress: "Delivery address",
    orderPaymentMethod: "Payment method",
    orderPayByCard: "Pay by bank card now",
    orderCardOnlyNote:
      "You pay while ordering, on the bank's secure page. Your order is confirmed once the payment goes through.",
    orderAltPrefix: "You can also order by calling ",
    orderAltMiddle: " or by messaging us on ",
    orderAltSuffix: ".",
    cardPaymentsUnavailable:
      "Online payment is temporarily unavailable. To order, call 041 44 88 55 or message us on Instagram.",
    orderPaymentPending: "Opening the bank’s secure payment page…",
    orderPaymentConfirmed: "Payment confirmed.",
    orderPaymentFailed:
      "Payment failed. Your basket is saved—please try again.",
    orderPaymentCancelled: "Payment was cancelled. Your basket is saved.",
    orderPaymentExpired: "The payment session expired. Your basket is saved.",
    orderPaymentTimeout: "Payment is not confirmed yet. Your basket is saved.",
    orderPlace: "Place order",
    orderSending: "Sending…",
    orderSuccess: "Your order has been registered.",
    orderFailure: "Could not submit your order. Please try again.",
    orderConflict:
      "An item’s price or availability changed. Review your basket and try again.",
    orderRequired:
      "Enter your name, a valid email, phone number, and delivery address.",
    nameRequired: "Enter your full name.",
    emailInvalid: "Enter a valid email address.",
    phoneRequired: "Enter your phone number.",
    addressRequired: "Enter your delivery address.",
    privacyConsentBefore: "I have read and agree to the ",
    privacyConsentLink: "Privacy Policy",
    privacyConsentAfter: ".",
    privacyConsentRequired: "Please accept the Privacy Policy to continue.",
    basketTotal: "Total",
    paymentTestMockLabel: "TEST / MOCK",
    paymentSandboxLabel: "AMERIABANK SANDBOX",
    paymentSandboxStorageError:
      "The browser cannot safely retain the payment attempt. Stop testing and check the previous attempt before retrying.",
    paymentSandboxDescription:
      "One-step bank sandbox payment: only AMD 10, separate from the basket value. Enter the test card on the bank’s page. No real order is created; the basket is preserved.",
    paymentSandboxAccessLabel: "Test access code (not your bank password)",
    paymentSandboxAccessAction: "Unlock payment test",
    paymentSandboxAccessError:
      "Could not unlock access. Check the code and retry.",
    paymentSandboxPending:
      "Payment is not confirmed yet by the bank. Check again; the basket is preserved.",
    paymentSandboxRecheck: "Recheck bank status",
    paymentSandboxCancelAction: "Cancel test payment",
    paymentSandboxCancelConfirm: "Cancel this test payment at Ameriabank?",
    paymentSandboxCancellationUnconfirmed:
      "Cancellation is not confirmed yet. Recheck the bank status.",
    paymentSandboxSuccess:
      "Payment confirmed by Ameriabank in the sandbox. No real order was placed; the basket is preserved.",
    paymentTestNoCharge:
      "Test simulation: no card is charged and no order is created.",
    paymentTestTitle: "Card payment test",
    paymentTestDescription: "Choose a simulated payment outcome",
    paymentTestPending: "Waiting for a simulated test outcome.",
    paymentTestSuccess: "Payment simulated successfully. No order was created.",
    paymentTestDeclined: "Payment decline simulated. No order was created.",
    paymentTestCancelled:
      "Payment cancellation simulated. No order was created.",
    paymentTestExpired: "Payment timeout simulated. No order was created.",
    paymentTestError:
      "Could not load the test session. Check access and retry.",
    paymentTestSuccessAction: "Simulate success",
    paymentTestDeclineAction: "Simulate decline",
    paymentTestCancelAction: "Simulate cancellation",
    paymentTestTimeoutAction: "Simulate timeout",
    paymentTestReturnSuccess:
      "Payment simulation succeeded. No order was placed; the basket is preserved.",
    paymentTestReturnDeclined:
      "Decline simulated. No order was placed; the basket is preserved.",
    paymentTestReturnCancelled:
      "Cancellation simulated. No order was placed; the basket is preserved.",
    paymentTestReturnExpired:
      "Timeout simulated. No order was placed; the basket is preserved.",
  },
};

export function parseLocale(value: string | null | undefined): Locale {
  return supportedLocales.includes(value as Locale) ? (value as Locale) : "hy";
}

@Injectable({ providedIn: "root" })
export class I18nService {
  readonly locale = signal<Locale>("hy");

  setLocale(value: string | null | undefined): void {
    this.locale.set(parseLocale(value));
  }

  t<K extends keyof Copy>(key: K): Copy[K] {
    return copy[this.locale()][key];
  }

  productCountLabel(count: number): string {
    if (this.locale() === "ru") {
      const lastTwo = count % 100;
      const lastDigit = count % 10;
      const noun =
        lastTwo >= 11 && lastTwo <= 14
          ? "товаров"
          : lastDigit === 1
            ? "товар"
            : lastDigit >= 2 && lastDigit <= 4
              ? "товара"
              : "товаров";
      return `${count} ${noun}`;
    }
    if (this.locale() === "en") {
      return `${count} ${count === 1 ? "product" : "products"}`;
    }
    return `${count} ${this.t("productsFound")}`;
  }
}
