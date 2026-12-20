import { MetaFeedService } from "./meta-feed.service";
import { Module } from "@nestjs/common";
import { PublicSeoController } from "./public-seo.controller";
import { SeoService } from "./seo.service";

@Module({
  controllers: [PublicSeoController],
  providers: [SeoService, MetaFeedService],
})
export class SeoModule {}
