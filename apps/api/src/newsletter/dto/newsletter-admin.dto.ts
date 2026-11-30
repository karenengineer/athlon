import { Transform, Type } from "class-transformer";
import {
  Equals,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from "class-validator";

const trim = ({ value }: { value: unknown }): unknown =>
  typeof value === "string" ? value.trim() : value;
const parseInteger = ({ value }: { value: unknown }): unknown =>
  typeof value === "string" && /^[0-9]+$/.test(value) ? Number(value) : value;

export class NewsletterSubscriberQueryDto {
  @IsOptional() @Transform(trim) @IsString() @MaxLength(320) q?: string;
  @IsOptional() @IsIn(["PENDING", "ACTIVE", "UNSUBSCRIBED"]) status?:
    | "PENDING"
    | "ACTIVE"
    | "UNSUBSCRIBED";
  @Transform(parseInteger) @IsInt() @Min(1) @Max(100_000) page = 1;
  @Transform(parseInteger) @IsInt() @Min(1) @Max(100) pageSize = 25;
}

export class NewsletterLocaleContentDto {
  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(150)
  @Matches(/\S/)
  subject!: string;
  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(10_000)
  @Matches(/\S/)
  body!: string;
}

/** The same newsletter in all three languages. */
export class NewsletterContentDto {
  @ValidateNested()
  @Type(() => NewsletterLocaleContentDto)
  hy!: NewsletterLocaleContentDto;
  @ValidateNested()
  @Type(() => NewsletterLocaleContentDto)
  ru!: NewsletterLocaleContentDto;
  @ValidateNested()
  @Type(() => NewsletterLocaleContentDto)
  en!: NewsletterLocaleContentDto;
}

export class CreateCampaignDto extends NewsletterContentDto {
  /** Typed by the admin in the confirmation step. */
  @Equals("SEND") confirm!: "SEND";
}
