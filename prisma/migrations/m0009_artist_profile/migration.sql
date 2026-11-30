-- Artist profile editing: stage-name change limit and stored profile photos.
-- AlterTable
ALTER TABLE "Artist" ADD COLUMN     "stageNameChangedAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "ProfileImage" (
    "id" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL DEFAULT 'image/jpeg',
    "size" INTEGER NOT NULL,
    "data" BYTEA NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProfileImage_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ProfileImage_ownerId_idx" ON "ProfileImage"("ownerId");

