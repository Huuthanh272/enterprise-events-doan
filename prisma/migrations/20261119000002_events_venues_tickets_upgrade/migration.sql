-- AlterTable
ALTER TABLE "Venue"
  ADD COLUMN "imageUrl" TEXT,
  ADD COLUMN "mapUrl" TEXT,
  ADD COLUMN "amenities" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];

-- AlterTable
ALTER TABLE "TicketType"
  ADD COLUMN "saleStartAt" TIMESTAMP(3),
  ADD COLUMN "saleEndAt" TIMESTAMP(3);
