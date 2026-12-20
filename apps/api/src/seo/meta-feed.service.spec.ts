import { ConfigService } from "@nestjs/config";
import { PrismaService } from "../database/prisma.service";
import { MetaFeedService } from "./meta-feed.service";

it("exports the full in-stock catalog with localized copy, stable IDs and absolute URLs", async () => {
  const product = {
    sku: "ABC",
    slug: "whey",
    price: "24000",
    translations: [
      { locale: "RU", name: "Протеин" },
      { locale: "HY", name: 'Սպիտակուց, "A"', shortDescription: "=test" },
    ],
    brand: { name: "Trec", translations: [] },
    images: [{ detailKey: "cover.webp" }],
  };
  const findMany = jest
    .fn()
    .mockResolvedValue([product, { ...product, images: [] }]);
  const service = new MetaFeedService(
    { product: { findMany } } as unknown as PrismaService,
    new ConfigService({ PUBLIC_SITE_ORIGIN: "https://shop.example/" }),
  );
  const csv = (await service.csv()).toString();
  expect(findMany.mock.calls[0][0].where).toMatchObject({
    published: true,
    availability: "IN_STOCK",
    price: { gt: 0 },
    currency: "AMD",
  });
  expect(findMany.mock.calls[0][0].select.images.orderBy[0]).toEqual({
    primary: "desc",
  });
  expect(csv.split("\r\n")).toEqual([
    "\uFEFFid,title,description,availability,condition,price,link,image_link,brand",
    'ABC,"Սպիտակուց, ""A""",\'=test,in stock,new,24000 AMD,https://shop.example/hy/product/whey,https://shop.example/api/v1/media/cover.webp,Trec',
  ]);
});
