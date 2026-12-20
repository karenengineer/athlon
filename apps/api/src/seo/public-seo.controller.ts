import { MetaFeedService } from "./meta-feed.service";
import { Controller, Get, StreamableFile } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { SeoService, SitemapInventory } from "./seo.service";

@ApiTags("seo")
@Controller("public/seo")
export class PublicSeoController {
  constructor(
    private readonly seo: SeoService,
    private readonly feed: MetaFeedService,
  ) {}

  @Get("meta-products.csv")
  async products(): Promise<StreamableFile> {
    return new StreamableFile(await this.feed.csv(), {
      type: "text/csv; charset=utf-8",
    });
  }

  @Get("sitemap")
  sitemap(): Promise<SitemapInventory> {
    return this.seo.sitemapInventory();
  }
}
