import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  Req,
  Res,
  StreamableFile,
  UseGuards,
} from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { Request, Response } from "express";
import { AdminAuthGuard, AdminPrincipal } from "../auth/admin-auth.guard";
import { CsrfGuard } from "../auth/csrf.guard";
import { toCsv } from "../finance/export/csv-export";
import { AdminNewsletterService } from "./admin-newsletter.service";
import {
  CreateCampaignDto,
  NewsletterContentDto,
  NewsletterSubscriberQueryDto,
} from "./dto/newsletter-admin.dto";

type AdminRequest = Request & { user?: AdminPrincipal };

@ApiTags("admin-newsletter")
@Controller("admin/newsletter")
@UseGuards(AdminAuthGuard)
export class AdminNewsletterController {
  constructor(private readonly newsletter: AdminNewsletterService) {}

  @Get("stats") stats(): Promise<unknown> {
    return this.newsletter.stats();
  }

  @Get("subscribers") list(
    @Query() query: NewsletterSubscriberQueryDto,
  ): Promise<unknown> {
    return this.newsletter.list(query);
  }

  /** ACTIVE subscribers only. */
  @Get("subscribers.csv") async exportActive(
    @Res({ passthrough: true }) response: Response,
  ): Promise<StreamableFile> {
    const rows = await this.newsletter.activeForExport();
    const date = new Date().toISOString().slice(0, 10);
    response.set({
      "Cache-Control": "no-store",
      "Content-Disposition": `attachment; filename="athlon-subscribers-${date}.csv"`,
      "Content-Type": "text/csv; charset=utf-8",
    });
    return new StreamableFile(
      toCsv(
        ["email", "locale", "source", "confirmedAt"],
        rows.map((row) => [
          row.email,
          row.locale.toLowerCase(),
          row.source.toLowerCase(),
          row.confirmedAt,
        ]),
      ),
    );
  }

  @Post("preview") @HttpCode(200) @UseGuards(CsrfGuard) preview(
    @Body() content: NewsletterContentDto,
  ): unknown {
    return this.newsletter.preview(content);
  }

  /** Sends all three language versions to the signed-in admin. */
  @Post("test") @HttpCode(200) @UseGuards(CsrfGuard) test(
    @Body() content: NewsletterContentDto,
    @Req() request: AdminRequest,
  ): Promise<unknown> {
    return this.newsletter.sendTest(content, request.user!.email);
  }

  @Get("campaigns") campaigns(): Promise<unknown> {
    return this.newsletter.campaigns();
  }

  @Get("campaigns/:id") campaign(
    @Param("id", ParseUUIDPipe) id: string,
  ): Promise<unknown> {
    return this.newsletter.campaign(id);
  }

  @Post("campaigns") @HttpCode(202) @UseGuards(CsrfGuard) create(
    @Body() input: CreateCampaignDto,
    @Req() request: AdminRequest,
  ): Promise<unknown> {
    const content = { hy: input.hy, ru: input.ru, en: input.en };
    return this.newsletter.createCampaign(content, request.user!.email);
  }
}
