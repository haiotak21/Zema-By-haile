-- Royalty months and per-artist payouts (pro-rata share of Pro revenue).
-- AlterTable
ALTER TABLE "RevenuePayout" ADD COLUMN     "amountSantim" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "paidAt" TIMESTAMP(3),
ADD COLUMN     "paidBy" TEXT,
ADD COLUMN     "paymentReference" TEXT,
ADD COLUMN     "periodId" TEXT,
ADD COLUMN     "plays" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "RoyaltyPeriod" (
    "id" TEXT NOT NULL,
    "period" TEXT NOT NULL,
    "revenueSantim" INTEGER NOT NULL,
    "sharePercent" DOUBLE PRECISION NOT NULL,
    "poolSantim" INTEGER NOT NULL,
    "totalPlays" INTEGER NOT NULL,
    "closedBy" TEXT NOT NULL,
    "closedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RoyaltyPeriod_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "RoyaltyPeriod_period_key" ON "RoyaltyPeriod"("period");

-- CreateIndex
CREATE UNIQUE INDEX "RevenuePayout_periodId_artistId_key" ON "RevenuePayout"("periodId", "artistId");

-- AddForeignKey
ALTER TABLE "RevenuePayout" ADD CONSTRAINT "RevenuePayout_periodId_fkey" FOREIGN KEY ("periodId") REFERENCES "RoyaltyPeriod"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- Existing rows (made before royalties existed): keep their amount, express it in santim.
UPDATE "RevenuePayout" SET "amountSantim" = "amount" * 100 WHERE "amountSantim" = 0;
UPDATE "RevenuePayout" SET "status" = 'paid' WHERE "status" = 'completed';
