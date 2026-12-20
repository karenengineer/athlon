import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { selectTranslation } from "../common/localization/locale";
import { PrismaService } from "../database/prisma.service";
import { toCsv } from "../finance/export/csv-export";

@Injectable()
export class MetaFeedService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  async csv(): Promise<Buffer> {
    const origin = new URL(this.config.getOrThrow<string>("PUBLIC_SITE_ORIGIN"))
      .origin;
    const products = await this.prisma.product.findMany({
      where: {
        published: true,
        availability: "IN_STOCK",
        price: { gt: 0 },
        currency: "AMD",
      },
      orderBy: { sku: "asc" },
      select: {
        sku: true,
        slug: true,
        price: true,
        translations: {
          select: { locale: true, name: true, shortDescription: true },
        },
        brand: {
          select: {
            name: true,
            translations: { select: { locale: true, name: true } },
          },
        },
        images: {
          orderBy: [{ primary: "desc" }, { position: "asc" }],
          take: 1,
          select: { detailKey: true },
        },
      },
    });
    const rows: string[][] = [];
    for (const product of products) {
      const copy = selectTranslation(product.translations, "HY");
      const image = product.images[0];
      if (!copy?.name.trim() || !image?.detailKey || !product.price) continue;
      const brand = product.brand;
      const brandName =
        brand &&
        (selectTranslation(brand.translations, "HY")?.name || brand.name);
      rows.push([
        product.sku,
        copy.name.trim(),
        copy.shortDescription?.trim() || copy.name.trim(),
        "in stock",
        "new",
        String(product.price) + " AMD",
        origin + "/hy/product/" + encodeURIComponent(product.slug),
        origin + "/api/v1/media/" + encodeURIComponent(image.detailKey),
        brandName?.trim() || "ATHLON",
      ]);
    }
    return toCsv(
      [
        "id",
        "title",
        "description",
        "availability",
        "condition",
        "price",
        "link",
        "image_link",
        "brand",
      ],
      rows,
    );
  }
}
