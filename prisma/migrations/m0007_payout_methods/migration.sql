-- Artist payout details (bank account or telebirr).
-- CreateTable
CREATE TABLE "ArtistPayoutMethod" (
    "id" TEXT NOT NULL,
    "artistId" TEXT NOT NULL,
    "method" TEXT NOT NULL,
    "accountHolderName" TEXT NOT NULL,
    "bankName" TEXT,
    "accountNumber" TEXT,
    "phone" TEXT,
    "updatedBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ArtistPayoutMethod_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ArtistPayoutMethod_artistId_key" ON "ArtistPayoutMethod"("artistId");

-- AddForeignKey
ALTER TABLE "ArtistPayoutMethod" ADD CONSTRAINT "ArtistPayoutMethod_artistId_fkey" FOREIGN KEY ("artistId") REFERENCES "Artist"("id") ON DELETE CASCADE ON UPDATE CASCADE;

