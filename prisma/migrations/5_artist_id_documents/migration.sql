-- Artist ID documents (staff-only, deleted after review).
-- AlterTable
ALTER TABLE "ArtistApplication" ADD COLUMN     "idDocumentDeletedAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "ArtistIdDocument" (
    "id" TEXT NOT NULL,
    "applicationId" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "sha256" TEXT NOT NULL,
    "data" BYTEA NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ArtistIdDocument_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ArtistIdDocument_applicationId_key" ON "ArtistIdDocument"("applicationId");

-- AddForeignKey
ALTER TABLE "ArtistIdDocument" ADD CONSTRAINT "ArtistIdDocument_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "ArtistApplication"("id") ON DELETE CASCADE ON UPDATE CASCADE;

