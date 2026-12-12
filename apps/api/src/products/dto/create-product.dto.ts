import { Type } from "class-transformer";
import {
  ArrayMinSize,
  ArrayUnique,
  IsBoolean,
  IsIn,
  IsInt,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  Max,
  Min,
  ValidateNested,
} from "class-validator";
import { ProductTranslationDto } from "./product-translation.dto";

export class CreateProductDto {
  @IsString()
  @MaxLength(100)
  @Matches(/\S/)
  sku!: string;

  @IsString()
  @MaxLength(180)
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
  slug!: string;

  @IsUUID()
  categoryId!: string;

  @IsOptional()
  @IsUUID()
  brandId?: string | null;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  price?: number | null;

  /** Old price, shown crossed out; must be higher than `price`. Null = no discount. */
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(9_999_999_999.99)
  compareAtPrice?: number | null;

  @IsIn(["IN_STOCK", "OUT_OF_STOCK", "PREORDER", "ON_REQUEST"])
  availability!: "IN_STOCK" | "OUT_OF_STOCK" | "PREORDER" | "ON_REQUEST";

  @IsObject()
  characteristics!: Record<string, unknown>;

  @IsBoolean()
  featured!: boolean;

  @IsBoolean()
  isNew!: boolean;

  @IsBoolean()
  published!: boolean;

  @IsInt()
  displayOrder!: number;

  @ArrayMinSize(1)
  @ArrayUnique((item: { locale: string }) => item.locale)
  @ValidateNested({ each: true })
  @Type(() => ProductTranslationDto)
  translations!: ProductTranslationDto[];
}
