import { Transform } from "class-transformer";
import { Equals, IsEmail, IsIn, MaxLength } from "class-validator";

const normalizeEmail = ({ value }: { value: unknown }): unknown =>
  typeof value === "string" ? value.trim().toLowerCase() : value;

export class SubscribeDto {
  @Transform(normalizeEmail) @IsEmail() @MaxLength(320) email!: string;
  @IsIn(["hy", "ru", "en"]) locale!: "hy" | "ru" | "en";
  @IsIn(["footer", "checkout"]) source!: "footer" | "checkout";
  /** The customer ticked the consent checkbox. */
  @Equals(true) consent!: true;
}
