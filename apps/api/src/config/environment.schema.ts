import Joi from "joi";

const ameriaRequiredWhenEnabled = Joi.string()
  .trim()
  .min(1)
  .when("AMERIA_PAYMENTS_ENABLED", {
    is: true,
    then: Joi.required(),
    otherwise: Joi.optional().allow(""),
  });

const ameriaHttpsUrl = Joi.string()
  .uri({ scheme: ["https"] })
  .custom((value, helpers) => {
    const url = new URL(value);
    if (url.username || url.password) return helpers.error("string.uri");
    return value;
  })
  .when("AMERIA_PAYMENTS_ENABLED", {
    is: true,
    then: Joi.required(),
    otherwise: Joi.optional().allow(""),
  });

const orderTelegramSetting = (pattern: RegExp) =>
  Joi.string().trim().empty("").pattern(pattern).messages({
    "string.pattern.base": "{#label} has an invalid format",
  });

export const environmentSchema = Joi.object({
  NODE_ENV: Joi.string()
    .valid("development", "test", "production")
    .default("development"),
  SWAGGER_ENABLED: Joi.boolean().default(process.env.NODE_ENV !== "production"),
  PORT: Joi.number().port().default(3000),
  DATABASE_URL: Joi.string()
    .uri({ scheme: ["postgresql", "postgres"] })
    .required(),
  CORS_ORIGINS: Joi.string().default("http://localhost:4200"),
  TRUST_PROXY_HOPS: Joi.number().integer().min(0).max(3).empty("").default(0),
  ACCESS_TOKEN_SECRET: Joi.string().min(32).required(),
  REFRESH_TOKEN_SECRET: Joi.string().min(32).required(),
  ACCESS_TOKEN_TTL_SECONDS: Joi.number().integer().min(60).default(900),
  REFRESH_TOKEN_TTL_SECONDS: Joi.number().integer().min(3600).default(2592000),
  CSRF_COOKIE_NAME: Joi.string().default("athlon_csrf"),
  UPLOAD_DIR: Joi.string().default("./uploads"),
  MAX_UPLOAD_BYTES: Joi.number().integer().min(1024).default(5242880),
  ADMIN_EMAIL: Joi.string().email().allow("").optional(),
  ADMIN_PASSWORD: Joi.string().min(12).allow("").optional(),
  RESEND_API_KEY: Joi.string().min(1).empty("").optional(),
  ORDER_FROM_EMAIL: Joi.string()
    .email()
    .empty("")
    .default("orders@athlonsport.am"),
  // Sender for discount-news emails; falls back to ORDER_FROM_EMAIL.
  NEWSLETTER_FROM_EMAIL: Joi.string().email().empty("").optional(),
  // Storefront origin used in links emailed to customers (review links).
  PUBLIC_SITE_ORIGIN: Joi.string()
    .uri({ scheme: ["https", "http"] })
    .empty("")
    .default("https://athlon.am"),
  ORDER_TELEGRAM_BOT_TOKEN: orderTelegramSetting(/^\d+:[A-Za-z0-9_-]+$/),
  ORDER_TELEGRAM_CHAT_ID: orderTelegramSetting(/^-?[1-9]\d{0,15}$/),
  AMERIA_PAYMENTS_ENABLED: Joi.boolean().default(false),
  AMERIA_API_BASE_URL: ameriaHttpsUrl,
  AMERIA_CHECKOUT_BASE_URL: ameriaHttpsUrl,
  AMERIA_MERCHANT_ID: ameriaRequiredWhenEnabled,
  AMERIA_USERNAME: ameriaRequiredWhenEnabled,
  AMERIA_PASSWORD: ameriaRequiredWhenEnabled,
  // Storefront origin the bank sends the shopper back to. It must be one of
  // the origins registered with Ameriabank for this merchant.
  AMERIA_RETURN_ORIGIN: Joi.string()
    .valid("https://athlon.am", "https://www.athlon.am")
    .when("AMERIA_PAYMENTS_ENABLED", {
      is: true,
      then: Joi.required(),
      otherwise: Joi.optional().allow(""),
    }),
  CARD_PAYMENT_TEST_FLOW_ENABLED: Joi.boolean().default(false),
  CARD_PAYMENT_TEST_MODE: Joi.string()
    .valid("MOCK", "AMERIA_SANDBOX")
    .default("MOCK"),
  CARD_PAYMENT_TEST_ACCESS_TOKEN: Joi.string()
    .min(32)
    .max(512)
    .when("CARD_PAYMENT_TEST_MODE", {
      is: "AMERIA_SANDBOX",
      then: Joi.required(),
      otherwise: Joi.optional().allow(""),
    }),
  AMERIA_SANDBOX_CLIENT_ID: Joi.string()
    .trim()
    .min(1)
    .when("CARD_PAYMENT_TEST_MODE", {
      is: "AMERIA_SANDBOX",
      then: Joi.required(),
      otherwise: Joi.optional().allow(""),
    }),
  AMERIA_SANDBOX_USERNAME: Joi.string()
    .trim()
    .min(1)
    .when("CARD_PAYMENT_TEST_MODE", {
      is: "AMERIA_SANDBOX",
      then: Joi.required(),
      otherwise: Joi.optional().allow(""),
    }),
  AMERIA_SANDBOX_PASSWORD: Joi.string()
    .min(1)
    .when("CARD_PAYMENT_TEST_MODE", {
      is: "AMERIA_SANDBOX",
      then: Joi.required(),
      otherwise: Joi.optional().allow(""),
    }),
  AMERIA_SANDBOX_RETURN_ORIGIN: Joi.string()
    .valid("https://athlon.am")
    .when("CARD_PAYMENT_TEST_MODE", {
      is: "AMERIA_SANDBOX",
      then: Joi.required(),
      otherwise: Joi.optional().allow(""),
    }),
}).and("ORDER_TELEGRAM_BOT_TOKEN", "ORDER_TELEGRAM_CHAT_ID");
