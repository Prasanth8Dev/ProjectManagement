-- AlterTable
ALTER TABLE "daily_work_updates" ADD COLUMN     "breaks" JSONB,
ADD COLUMN     "endTime" TEXT,
ADD COLUMN     "startTime" TEXT;
