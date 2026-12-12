-- Old price shown crossed out next to the selling price (discount display only).
ALTER TABLE "Product" ADD COLUMN "compareAtPrice" DECIMAL(12,2);
