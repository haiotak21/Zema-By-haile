-- AlterTable
ALTER TABLE "User" ADD COLUMN     "proExpiresAt" TIMESTAMP(3),
ADD COLUMN     "tokenVersion" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "ArtistApplication" ADD COLUMN     "genres" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "portfolioLink" TEXT,
ADD COLUMN     "reviewNotes" TEXT,
ADD COLUMN     "socialLinks" JSONB;

-- AlterTable
ALTER TABLE "Song" ADD COLUMN     "moderationStatus" TEXT NOT NULL DEFAULT 'pending',
ADD COLUMN     "rejectionReason" TEXT,
ADD COLUMN     "releaseDate" DATE NOT NULL DEFAULT CURRENT_TIMESTAMP,
ALTER COLUMN "approved" SET DEFAULT false;

-- AlterTable
ALTER TABLE "Lyric" ADD COLUMN     "lrcLines" JSONB NOT NULL DEFAULT '[]',
ADD COLUMN     "rejectionReason" TEXT,
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ALTER COLUMN "status" SET DEFAULT 'pending';

-- AlterTable
ALTER TABLE "Playlist" ADD COLUMN     "coverUrl" TEXT,
ADD COLUMN     "description" TEXT,
ADD COLUMN     "isPublic" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "ModerationItem" ADD COLUMN     "reason" TEXT;

-- CreateTable
CREATE TABLE "Artist" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "name" TEXT NOT NULL,
    "stageName" TEXT NOT NULL,
    "bio" TEXT NOT NULL DEFAULT '',
    "imageUrl" TEXT,
    "verified" BOOLEAN NOT NULL DEFAULT true,
    "genre" TEXT NOT NULL DEFAULT 'Ethio-Pop',
    "socialLinks" JSONB,
    "totalPlays" INTEGER NOT NULL DEFAULT 0,
    "regionStats" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Artist_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PlayEvent" (
    "id" TEXT NOT NULL,
    "songId" TEXT NOT NULL,
    "userId" TEXT,
    "listenerKey" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PlayEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Payment" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "provider" TEXT NOT NULL DEFAULT 'chapa',
    "txRef" TEXT NOT NULL,
    "plan" TEXT NOT NULL,
    "amount" INTEGER NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'ETB',
    "status" TEXT NOT NULL DEFAULT 'pending',
    "providerRef" TEXT,
    "checkoutUrl" TEXT,
    "verifiedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Payment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Artist_userId_key" ON "Artist"("userId");

-- CreateIndex
CREATE INDEX "PlayEvent_songId_createdAt_idx" ON "PlayEvent"("songId", "createdAt");

-- CreateIndex
CREATE INDEX "PlayEvent_listenerKey_songId_createdAt_idx" ON "PlayEvent"("listenerKey", "songId", "createdAt");

-- CreateIndex
CREATE INDEX "PlayEvent_createdAt_idx" ON "PlayEvent"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Payment_txRef_key" ON "Payment"("txRef");

-- CreateIndex
CREATE INDEX "Payment_userId_createdAt_idx" ON "Payment"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "User_phone_idx" ON "User"("phone");

-- CreateIndex
CREATE INDEX "ArtistApplication_status_createdAt_idx" ON "ArtistApplication"("status", "createdAt");

-- CreateIndex
CREATE INDEX "ArtistApplication_userId_idx" ON "ArtistApplication"("userId");

-- CreateIndex
CREATE INDEX "Song_approved_createdAt_idx" ON "Song"("approved", "createdAt");

-- CreateIndex
CREATE INDEX "Song_moderationStatus_createdAt_idx" ON "Song"("moderationStatus", "createdAt");

-- CreateIndex
CREATE INDEX "Song_artistId_idx" ON "Song"("artistId");

-- CreateIndex
CREATE INDEX "Song_approved_isTrending_idx" ON "Song"("approved", "isTrending");

-- CreateIndex
CREATE INDEX "Song_approved_isFeatured_idx" ON "Song"("approved", "isFeatured");

-- CreateIndex
CREATE INDEX "Lyric_status_idx" ON "Lyric"("status");

-- CreateIndex
CREATE INDEX "Playlist_userId_idx" ON "Playlist"("userId");

-- CreateIndex
CREATE INDEX "Follow_artistId_idx" ON "Follow"("artistId");

-- CreateIndex
CREATE INDEX "SupportTicket_status_createdAt_idx" ON "SupportTicket"("status", "createdAt");

-- CreateIndex
CREATE INDEX "ModerationItem_status_createdAt_idx" ON "ModerationItem"("status", "createdAt");

-- CreateIndex
CREATE INDEX "AuditLog_createdAt_idx" ON "AuditLog"("createdAt");

-- CreateIndex
CREATE INDEX "AuditLog_actorId_idx" ON "AuditLog"("actorId");

-- CreateIndex
CREATE INDEX "RevenuePayout_artistId_idx" ON "RevenuePayout"("artistId");

-- ---------------------------------------------------------------------------
-- DATA REPAIR (hand-written): make existing rows satisfy the new foreign keys.
-- Safe on an empty database (every statement is a no-op).
-- ---------------------------------------------------------------------------

-- Songs/payouts referenced artist ids that only existed in server memory: create Artist rows for them.
INSERT INTO "Artist" ("id", "name", "stageName", "updatedAt")
SELECT DISTINCT ON (s."artistId") s."artistId", s."artistName", s."artistName", CURRENT_TIMESTAMP
FROM "Song" s
WHERE NOT EXISTS (SELECT 1 FROM "Artist" a WHERE a."id" = s."artistId")
ORDER BY s."artistId", s."createdAt" DESC;

INSERT INTO "Artist" ("id", "name", "stageName", "updatedAt")
SELECT DISTINCT p."artistId", 'Unknown artist', 'Unknown artist', CURRENT_TIMESTAMP
FROM "RevenuePayout" p
WHERE NOT EXISTS (SELECT 1 FROM "Artist" a WHERE a."id" = p."artistId");

-- Artists approved by the previous server version used the id "artist-<userId>": link them to their user.
UPDATE "Artist" a SET "userId" = u."id"
FROM "User" u
WHERE a."userId" IS NULL AND a."id" = 'artist-' || u."id"
  AND NOT EXISTS (SELECT 1 FROM "Artist" a2 WHERE a2."userId" = u."id");

-- Existing songs: derive the new moderation status from the old approved flag.
UPDATE "Song" SET "moderationStatus" = CASE WHEN "approved" THEN 'approved' ELSE 'pending' END;

-- Remove rows that point at users/songs/artists that never existed in the database.
DELETE FROM "Lyric" l WHERE NOT EXISTS (SELECT 1 FROM "Song" s WHERE s."id" = l."songId");
DELETE FROM "Playlist" p WHERE NOT EXISTS (SELECT 1 FROM "User" u WHERE u."id" = p."userId");
DELETE FROM "Like" l WHERE NOT EXISTS (SELECT 1 FROM "User" u WHERE u."id" = l."userId")
                        OR NOT EXISTS (SELECT 1 FROM "Song" s WHERE s."id" = l."songId");
DELETE FROM "Follow" f WHERE NOT EXISTS (SELECT 1 FROM "User" u WHERE u."id" = f."userId")
                          OR NOT EXISTS (SELECT 1 FROM "Artist" a WHERE a."id" = f."artistId");
DELETE FROM "ArtistApplication" x WHERE NOT EXISTS (SELECT 1 FROM "User" u WHERE u."id" = x."userId");

-- AddForeignKey
ALTER TABLE "Artist" ADD CONSTRAINT "Artist_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ArtistApplication" ADD CONSTRAINT "ArtistApplication_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Song" ADD CONSTRAINT "Song_artistId_fkey" FOREIGN KEY ("artistId") REFERENCES "Artist"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Lyric" ADD CONSTRAINT "Lyric_songId_fkey" FOREIGN KEY ("songId") REFERENCES "Song"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Playlist" ADD CONSTRAINT "Playlist_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Like" ADD CONSTRAINT "Like_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Like" ADD CONSTRAINT "Like_songId_fkey" FOREIGN KEY ("songId") REFERENCES "Song"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Follow" ADD CONSTRAINT "Follow_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Follow" ADD CONSTRAINT "Follow_artistId_fkey" FOREIGN KEY ("artistId") REFERENCES "Artist"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlayEvent" ADD CONSTRAINT "PlayEvent_songId_fkey" FOREIGN KEY ("songId") REFERENCES "Song"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlayEvent" ADD CONSTRAINT "PlayEvent_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RevenuePayout" ADD CONSTRAINT "RevenuePayout_artistId_fkey" FOREIGN KEY ("artistId") REFERENCES "Artist"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

