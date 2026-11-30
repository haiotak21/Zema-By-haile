-- Saved AI-generated tracks (private to their owner; replaces the old Firestore collection).
-- CreateTable
CREATE TABLE "GeneratedTrack" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "prompt" TEXT NOT NULL DEFAULT '',
    "model" TEXT NOT NULL,
    "lyrics" TEXT NOT NULL DEFAULT '',
    "mimeType" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "audio" BYTEA NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GeneratedTrack_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "GeneratedTrack_userId_createdAt_idx" ON "GeneratedTrack"("userId", "createdAt");

-- AddForeignKey
ALTER TABLE "GeneratedTrack" ADD CONSTRAINT "GeneratedTrack_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

