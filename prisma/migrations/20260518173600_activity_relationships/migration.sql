ALTER TYPE "ActivityType" ADD VALUE IF NOT EXISTS 'follow_request';
ALTER TYPE "ActivityType" ADD VALUE IF NOT EXISTS 'mention';
ALTER TYPE "ActivityType" ADD VALUE IF NOT EXISTS 'verified';

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'FollowRequestStatus') THEN
        CREATE TYPE "FollowRequestStatus" AS ENUM ('pending', 'accepted', 'hidden', 'rejected');
    END IF;
END $$;

ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "isPrivate" BOOLEAN NOT NULL DEFAULT false;

CREATE TABLE IF NOT EXISTS "FollowRequest" (
    "id" TEXT NOT NULL,
    "requesterId" TEXT NOT NULL,
    "targetId" TEXT NOT NULL,
    "status" "FollowRequestStatus" NOT NULL DEFAULT 'pending',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FollowRequest_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "FollowRequest_requesterId_targetId_key" ON "FollowRequest"("requesterId", "targetId");
CREATE INDEX IF NOT EXISTS "FollowRequest_targetId_status_createdAt_idx" ON "FollowRequest"("targetId", "status", "createdAt");

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'FollowRequest_requesterId_fkey'
    ) THEN
        ALTER TABLE "FollowRequest" ADD CONSTRAINT "FollowRequest_requesterId_fkey" FOREIGN KEY ("requesterId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'FollowRequest_targetId_fkey'
    ) THEN
        ALTER TABLE "FollowRequest" ADD CONSTRAINT "FollowRequest_targetId_fkey" FOREIGN KEY ("targetId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;

ALTER TABLE "Activity" ADD COLUMN IF NOT EXISTS "followRequestId" TEXT;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'Activity_followRequestId_fkey'
    ) THEN
        ALTER TABLE "Activity" ADD CONSTRAINT "Activity_followRequestId_fkey" FOREIGN KEY ("followRequestId") REFERENCES "FollowRequest"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END $$;
