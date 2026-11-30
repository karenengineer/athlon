import {
  Body,
  Controller,
  Get,
  Header,
  HttpCode,
  Post,
  Query,
  Res,
  UseGuards,
} from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { Throttle, ThrottlerGuard } from "@nestjs/throttler";
import { Response } from "express";
import { SubscribeDto } from "./dto/subscribe.dto";
import { NewsletterService } from "./newsletter.service";

const locales = new Set(["hy", "ru", "en"]);
const pageLocale = (value?: string) =>
  value && locales.has(value) ? value : "hy";

/** Subscribe to ATHLON discount news, confirm, and unsubscribe. */
@ApiTags("newsletter")
@Controller("public/newsletter")
@UseGuards(ThrottlerGuard)
export class NewsletterController {
  constructor(private readonly newsletter: NewsletterService) {}

  /** Same 202 answer for new, pending, active or unsubscribed addresses. */
  @Post("subscribe")
  @HttpCode(202)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Header("Cache-Control", "no-store")
  async subscribe(@Body() input: SubscribeDto): Promise<{ ok: true }> {
    await this.newsletter.subscribe(input);
    return { ok: true };
  }

  @Get("confirm")
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @Header("Cache-Control", "no-store")
  @Header("Referrer-Policy", "no-referrer")
  @Header("X-Robots-Tag", "noindex, nofollow")
  async confirm(
    @Query("token") token: string | undefined,
    @Query("locale") locale: string | undefined,
    @Res() response: Response,
  ): Promise<void> {
    const result = await this.newsletter.confirm(String(token ?? ""));
    response.redirect(
      303,
      `/${pageLocale(locale)}/newsletter/confirmed${result === "ok" ? "" : `?status=${result}`}`,
    );
  }

  @Get("unsubscribe")
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @Header("Cache-Control", "no-store")
  @Header("Referrer-Policy", "no-referrer")
  @Header("X-Robots-Tag", "noindex, nofollow")
  async unsubscribe(
    @Query("token") token: string | undefined,
    @Query("locale") locale: string | undefined,
    @Res() response: Response,
  ): Promise<void> {
    const result = await this.newsletter.unsubscribe(String(token ?? ""));
    response.redirect(
      303,
      `/${pageLocale(locale)}/newsletter/unsubscribed${result === "ok" ? "" : `?status=${result}`}`,
    );
  }

  /** One-click unsubscribe from mail apps (List-Unsubscribe-Post). */
  @Post("unsubscribe")
  @HttpCode(200)
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @Header("Cache-Control", "no-store")
  async unsubscribeOneClick(
    @Query("token") token: string | undefined,
  ): Promise<{ ok: boolean }> {
    return {
      ok: (await this.newsletter.unsubscribe(String(token ?? ""))) === "ok",
    };
  }
}
