-- AlterTable
ALTER TABLE "Video" ALTER COLUMN "fileId" DROP NOT NULL,
ADD COLUMN "youtubeUrl" TEXT;

