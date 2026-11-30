import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { AdminNewsletterController } from "./admin-newsletter.controller";
import { AdminNewsletterService } from "./admin-newsletter.service";
import { NewsletterController } from "./newsletter.controller";
import { NewsletterEmailService } from "./newsletter-email.service";
import { NewsletterSenderService } from "./newsletter-sender.service";
import { NewsletterService } from "./newsletter.service";

@Module({
  imports: [AuthModule],
  controllers: [NewsletterController, AdminNewsletterController],
  providers: [
    NewsletterService,
    NewsletterEmailService,
    NewsletterSenderService,
    AdminNewsletterService,
  ],
  exports: [NewsletterService],
})
export class NewsletterModule {}
