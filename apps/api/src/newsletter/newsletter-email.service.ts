import { Injectable, ServiceUnavailableException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import {
  NewsletterLocale,
  STORE_NAME,
  newsletterEmailCopy,
} from "./newsletter-copy";

export interface RenderedEmail {
  subject: string;
  text: string;
  html: string;
}

export function escapeHtml(value: string): string {
  return value.replace(
    /[&<>"']/g,
    (character) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        character
      ] ?? character,
  );
}

const urlPattern = /https?:\/\/[^\s<>"']+[^\s<>"'.,;:!?)]/g;

/** Plain text written by the admin → safe HTML paragraphs with links. */
export function bodyToHtml(body: string): string {
  return body
    .replace(/\r\n?/g, "\n")
    .trim()
    .split(/\n{2,}/)
    .map((paragraph) => {
      const parts: string[] = [];
      let last = 0;
      for (const match of paragraph.matchAll(urlPattern)) {
        const index = match.index ?? 0;
        parts.push(escapeHtml(paragraph.slice(last, index)));
        const url = escapeHtml(match[0]);
        parts.push(
          `<a href="${url}" style="color:#b0124f;font-weight:700">${url}</a>`,
        );
        last = index + match[0].length;
      }
      parts.push(escapeHtml(paragraph.slice(last)));
      return `<p style="margin:0 0 16px">${parts.join("").replace(/\n/g, "<br>")}</p>`;
    })
    .join("");
}

function layout(
  locale: NewsletterLocale,
  content: string,
  unsubscribeUrl: string,
): string {
  const copy = newsletterEmailCopy[locale];
  return [
    `<!doctype html><html lang="${locale}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>`,
    `<body style="margin:0;padding:0;background:#f0f0f2">`,
    `<div style="max-width:560px;margin:0 auto;padding:24px 16px;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.5;color:#171719">`,
    `<div style="padding:16px 20px;border-radius:12px 12px 0 0;background:#080809;color:#ffffff;font-size:20px;font-weight:900;font-style:italic">${STORE_NAME}</div>`,
    `<div style="padding:24px 20px;border-radius:0 0 12px 12px;background:#ffffff">${content}</div>`,
    `<p style="margin:16px 4px 0;color:#66666b;font-size:13px">${escapeHtml(copy.footer)}<br>`,
    `<a href="${escapeHtml(unsubscribeUrl)}" style="color:#66666b">${escapeHtml(copy.unsubscribe)}</a> · ${STORE_NAME} · athlon.am</p>`,
    `</div></body></html>`,
  ].join("");
}

function textFooter(locale: NewsletterLocale, unsubscribeUrl: string): string {
  const copy = newsletterEmailCopy[locale];
  return `\n\n—\n${copy.footer}\n${copy.unsubscribe}: ${unsubscribeUrl}\n${STORE_NAME} · athlon.am`;
}

export function renderConfirmation(
  locale: NewsletterLocale,
  confirmUrl: string,
  unsubscribeUrl: string,
): RenderedEmail {
  const copy = newsletterEmailCopy[locale];
  const content = [
    `<p style="margin:0 0 16px">${escapeHtml(copy.confirmIntro)}</p>`,
    `<p style="margin:0 0 16px"><a href="${escapeHtml(confirmUrl)}" style="display:inline-block;padding:14px 22px;border-radius:10px;background:#171719;color:#ffffff;font-weight:700;text-decoration:none">${escapeHtml(copy.confirmAction)}</a></p>`,
    `<p style="margin:0;color:#66666b;font-size:13px">${escapeHtml(copy.confirmNote)}</p>`,
  ].join("");
  return {
    subject: copy.confirmSubject,
    text: `${copy.confirmIntro}\n\n${copy.confirmAction}: ${confirmUrl}\n\n${copy.confirmNote}${textFooter(locale, unsubscribeUrl)}`,
    html: layout(locale, content, unsubscribeUrl),
  };
}

export function renderNewsletter(
  locale: NewsletterLocale,
  subject: string,
  body: string,
  unsubscribeUrl: string,
): RenderedEmail {
  return {
    subject,
    text: `${body.replace(/\r\n?/g, "\n").trim()}${textFooter(locale, unsubscribeUrl)}`,
    html: layout(locale, bodyToHtml(body), unsubscribeUrl),
  };
}

/** Sends newsletter emails through the same provider as order emails. */
@Injectable()
export class NewsletterEmailService {
  constructor(private readonly config: ConfigService) {}

  origin(): string {
    return this.config
      .get<string>("PUBLIC_SITE_ORIGIN", "https://athlon.am")
      .replace(/\/+$/, "");
  }

  unsubscribeUrl(locale: NewsletterLocale, token: string): string {
    return `${this.origin()}/api/v1/public/newsletter/unsubscribe?token=${token}&locale=${locale}`;
  }

  confirmUrl(locale: NewsletterLocale, token: string): string {
    return `${this.origin()}/api/v1/public/newsletter/confirm?token=${token}&locale=${locale}`;
  }

  async send(
    to: string,
    email: RenderedEmail,
    unsubscribeUrl: string,
    idempotencyKey: string,
  ): Promise<void> {
    const apiKey = this.config.get<string>("RESEND_API_KEY");
    const from =
      this.config.get<string>("NEWSLETTER_FROM_EMAIL") ||
      this.config.get<string>("ORDER_FROM_EMAIL");
    if (!apiKey || !from) {
      throw new ServiceUnavailableException("Email service unavailable");
    }
    try {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          "Idempotency-Key": idempotencyKey,
        },
        body: JSON.stringify({
          to: [to],
          from: `${STORE_NAME} <${from}>`,
          subject: email.subject,
          text: email.text,
          html: email.html,
          // One-click unsubscribe in mail apps (RFC 8058).
          headers: {
            "List-Unsubscribe": `<${unsubscribeUrl}>`,
            "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
          },
        }),
        signal: AbortSignal.timeout(8_000),
      });
      if (!response.ok) throw new Error("Email provider rejected message");
    } catch {
      throw new ServiceUnavailableException("Email service unavailable");
    }
  }
}
