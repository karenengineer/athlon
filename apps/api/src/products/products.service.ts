import { Injectable, NotFoundException } from "@nestjs/common";
import { Prisma } from "../generated/prisma/client";
import { Locale } from "../generated/prisma/enums";
import { parseLocale, selectTranslation } from "../common/localization/locale";
import { PrismaService } from "../database/prisma.service";
import { productVideoMetadata } from "../media/product-video";
import { ProductQueryDto } from "./dto/product-query.dto";
import {
  aliasCompletions,
  aliasCorrections,
  canCorrectProductSearch,
  normalizeProductSearch,
  productSearchWhere,
  searchVocabularyLimit,
  titleCorrections,
} from "./catalog-search";

const suggestionLimit = 8;

export interface ProductRating {
  average: number;
  count: number;
}

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  async listPublic(query: ProductQueryDto): Promise<unknown> {
    const locale = parseLocale(query.locale);
    const page = query.page ?? 1;
    const pageSize = Math.min(query.pageSize ?? 24, 48);
    const scope: Prisma.ProductWhereInput = {
      published: true,
      ...(query.category
        ? {
            category: {
              OR: [
                { slug: query.category },
                { parent: { slug: query.category } },
              ],
            },
          }
        : {}),
      ...(query.brand ? { brand: { slug: query.brand } } : {}),
      ...(query.availability ? { availability: query.availability } : {}),
      ...(query.minPrice !== undefined || query.maxPrice !== undefined
        ? {
            price: {
              ...(query.minPrice !== undefined ? { gte: query.minPrice } : {}),
              ...(query.maxPrice !== undefined ? { lte: query.maxPrice } : {}),
            },
          }
        : {}),
    };
    const term = normalizeProductSearch(query.q);
    const orderBy = this.orderBy(query.sort);
    const fetchPage = (where: Prisma.ProductWhereInput) =>
      Promise.all([
        this.prisma.product.count({ where }),
        this.prisma.product.findMany({
          where,
          orderBy,
          skip: (page - 1) * pageSize,
          take: pageSize,
          include: this.publicInclude(),
        }),
      ]);
    let [total, products] = await fetchPage(productSearchWhere(scope, term));
    let correctedQuery: string | undefined;
    if (total === 0 && canCorrectProductSearch(term)) {
      const candidate = await this.findCorrection(scope, term);
      if (candidate) {
        [total, products] = await fetchPage(
          productSearchWhere(scope, candidate),
        );
        if (total > 0) correctedQuery = candidate;
      }
    }
    const ratings = await this.ratings(products);
    return {
      items: products.map((product) =>
        this.toPublicProduct(product, locale, false, ratings.get(product.id)),
      ),
      meta: {
        page,
        pageSize,
        total,
        totalPages: Math.ceil(total / pageSize),
        ...(correctedQuery ? { correctedQuery } : {}),
      },
    };
  }

  async listFeatured(locale?: string): Promise<unknown[]> {
    return this.listFlagged("featured", locale);
  }

  async listNew(locale?: string): Promise<unknown[]> {
    return this.listFlagged("isNew", locale);
  }

  async detail(slug: string, localeValue?: string): Promise<unknown> {
    const locale = parseLocale(localeValue);
    const product = await this.prisma.product.findFirst({
      where: { slug, published: true },
      include: this.publicInclude(),
    });
    if (!product) throw new NotFoundException("Product not found");
    const ratings = await this.ratings([product]);
    return this.toPublicProduct(product, locale, true, ratings.get(product.id));
  }

  async suggestions(
    q: string,
    localeValue?: string,
    includeTerms = false,
  ): Promise<unknown[]> {
    const locale = parseLocale(localeValue);
    const term = normalizeProductSearch(q);
    if (term.length < 2) return [];
    const scope = { published: true };
    const fetchSuggestions = (value: string) =>
      this.prisma.product.findMany({
        where: productSearchWhere(scope, value),
        take: suggestionLimit,
        orderBy: [{ displayOrder: "asc" }, { slug: "asc" }],
        include: { translations: true },
      });
    const completions = includeTerms ? aliasCompletions(term) : [];
    const [directProducts, termSuggestions] = await Promise.all([
      fetchSuggestions(term),
      Promise.all(
        completions.map(async (query) => {
          const match = await this.prisma.product.findFirst({
            where: productSearchWhere(scope, query),
            select: { id: true },
          });
          return match ? { query, name: query } : null;
        }),
      ),
    ]);
    let products = directProducts;
    if (!products.length && canCorrectProductSearch(term)) {
      const corrected = await this.findCorrection(scope, term);
      if (corrected) products = await fetchSuggestions(corrected);
    }
    const productSuggestions = products.map((product) => ({
      slug: product.slug,
      name:
        selectTranslation<any>(product.translations, locale)?.name ??
        product.slug,
    }));
    return [
      ...termSuggestions.filter((suggestion) => suggestion !== null),
      ...productSuggestions,
    ].slice(0, suggestionLimit);
  }

  private async findCorrection(
    scope: Prisma.ProductWhereInput,
    term: string,
  ): Promise<string | undefined> {
    const aliases = aliasCorrections(term);
    const findMatch = async (options: string[]) => {
      for (const option of options) {
        const match = await this.prisma.product.findFirst({
          where: productSearchWhere(scope, option),
          select: { id: true },
        });
        if (match) return option;
      }
      return undefined;
    };
    const alias = await findMatch(aliases);
    if (alias) return alias;

    const titles = await this.prisma.productTranslation.findMany({
      where: { product: scope },
      select: { name: true },
      orderBy: [{ productId: "asc" }, { locale: "asc" }],
      take: searchVocabularyLimit,
    });
    return findMatch(
      titleCorrections(term, titles).filter(
        (option) => !aliases.includes(option),
      ),
    );
  }

  private async listFlagged(
    flag: "featured" | "isNew",
    localeValue?: string,
  ): Promise<unknown[]> {
    const locale = parseLocale(localeValue);
    const products = await this.prisma.product.findMany({
      where: { published: true, [flag]: true },
      orderBy: [{ displayOrder: "asc" }, { createdAt: "desc" }],
      take: 12,
      include: this.publicInclude(),
    });
    const ratings = await this.ratings(products);
    return products.map((product) =>
      this.toPublicProduct(product, locale, false, ratings.get(product.id)),
    );
  }

  /**
   * Average and count of approved reviews for a page of products, in one
   * grouped query. Pending or rejected reviews never count.
   */
  async ratings(
    products: Array<{ id: string }>,
  ): Promise<Map<string, ProductRating>> {
    const ids = products.map((product) => product.id);
    if (!ids.length) return new Map();
    const groups = await this.prisma.productReview.groupBy({
      by: ["productId"],
      where: { productId: { in: ids }, status: "APPROVED" },
      _avg: { rating: true },
      _count: { _all: true },
    });
    return new Map(
      groups
        .filter((group) => group._count._all > 0 && group._avg.rating !== null)
        .map((group) => [
          group.productId,
          {
            average: Math.round(group._avg.rating! * 10) / 10,
            count: group._count._all,
          },
        ]),
    );
  }

  private publicInclude(): Prisma.ProductInclude {
    return {
      video: true,
      translations: true,
      category: { include: { translations: true } },
      brand: { include: { translations: true } },
      images: { orderBy: { position: "asc" }, include: { translations: true } },
    };
  }

  private orderBy(
    sort: ProductQueryDto["sort"],
  ): Prisma.ProductOrderByWithRelationInput[] {
    if (sort === "priceAsc") return [{ price: "asc" }, { displayOrder: "asc" }];
    if (sort === "priceDesc")
      return [{ price: "desc" }, { displayOrder: "asc" }];
    if (sort === "newest") return [{ createdAt: "desc" }];
    return [{ displayOrder: "asc" }, { createdAt: "desc" }];
  }

  private toPublicProduct(
    product: any,
    locale: Locale,
    detailed = false,
    rating?: ProductRating,
  ): unknown {
    const translation = selectTranslation<any>(product.translations, locale);
    const categoryTranslation = selectTranslation<any>(
      product.category.translations,
      locale,
    );
    const brandTranslation = product.brand
      ? selectTranslation<any>(product.brand.translations, locale)
      : undefined;
    const images = product.images as Array<{
      id: string;
      thumbnailKey: string;
      cardKey: string;
      detailKey: string;
      translations: Array<{ locale: Locale; altText: string }>;
      primary: boolean;
    }>;
    return {
      id: product.id,
      sku: product.sku,
      slug: product.slug,
      name: translation?.name ?? product.slug,
      shortDescription: translation?.shortDescription ?? null,
      ...(detailed ? { description: translation?.description ?? null } : {}),
      price: product.price === null ? null : String(product.price),
      // Only a real discount: an old price above the current price.
      oldPrice:
        product.price !== null &&
        product.compareAtPrice !== null &&
        product.compareAtPrice !== undefined &&
        Number(product.compareAtPrice) > Number(product.price)
          ? String(product.compareAtPrice)
          : null,
      currency: product.currency,
      availability: product.availability,
      featured: product.featured,
      isNew: product.isNew,
      ...(detailed ? { characteristics: product.characteristics } : {}),
      category: {
        slug: product.category.slug,
        name: categoryTranslation?.name ?? product.category.slug,
      },
      brand: product.brand
        ? {
            slug: product.brand.slug,
            name: brandTranslation?.name ?? product.brand.name,
          }
        : null,
      previewVideo: productVideoMetadata(product.video),
      rating: rating ?? null,
      images: images.map((image) => ({
        id: image.id,
        thumbnailUrl: `/api/v1/media/${image.thumbnailKey}`,
        cardUrl: `/api/v1/media/${image.cardKey}`,
        detailUrl: `/api/v1/media/${image.detailKey}`,
        alt:
          selectTranslation(image.translations, locale)?.altText ??
          translation?.name ??
          product.slug,
        primary: image.primary,
      })),
    };
  }
}
