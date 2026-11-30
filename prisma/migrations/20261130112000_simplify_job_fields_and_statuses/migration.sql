-- DropCustomFields
DROP TABLE IF EXISTS "CustomFieldValue" CASCADE;
DROP TABLE IF EXISTS "CustomField" CASCADE;
DROP TYPE IF EXISTS "CustomFieldType";

-- Migrate ApplicationStatus Enum safely
CREATE TYPE "ApplicationStatus_new" AS ENUM ('APPLIED', 'INTERVIEWING', 'REJECTED', 'SELECTED');

ALTER TABLE "JobApplication" ALTER COLUMN "status" DROP DEFAULT;

ALTER TABLE "JobApplication"
  ALTER COLUMN "status" TYPE "ApplicationStatus_new"
  USING (
    CASE "status"::text
      WHEN 'INTERVIEWING' THEN 'INTERVIEWING'::"ApplicationStatus_new"
      WHEN 'ASSESSMENT' THEN 'INTERVIEWING'::"ApplicationStatus_new"
      WHEN 'INTERVIEW_SCHEDULED' THEN 'INTERVIEWING'::"ApplicationStatus_new"
      WHEN 'OFFER_RECEIVED' THEN 'SELECTED'::"ApplicationStatus_new"
      WHEN 'OFFER_ACCEPTED' THEN 'SELECTED'::"ApplicationStatus_new"
      WHEN 'REJECTED' THEN 'REJECTED'::"ApplicationStatus_new"
      WHEN 'WITHDRAWN' THEN 'REJECTED'::"ApplicationStatus_new"
      WHEN 'NO_RESPONSE' THEN 'REJECTED'::"ApplicationStatus_new"
      ELSE 'APPLIED'::"ApplicationStatus_new"
    END
  );

ALTER TABLE "ApplicationStatusHistory"
  ALTER COLUMN "previousStatus" TYPE "ApplicationStatus_new"
  USING (
    CASE
      WHEN "previousStatus" IS NULL THEN NULL
      WHEN "previousStatus"::text IN ('INTERVIEWING', 'ASSESSMENT', 'INTERVIEW_SCHEDULED') THEN 'INTERVIEWING'::"ApplicationStatus_new"
      WHEN "previousStatus"::text IN ('OFFER_RECEIVED', 'OFFER_ACCEPTED') THEN 'SELECTED'::"ApplicationStatus_new"
      WHEN "previousStatus"::text IN ('REJECTED', 'WITHDRAWN', 'NO_RESPONSE') THEN 'REJECTED'::"ApplicationStatus_new"
      ELSE 'APPLIED'::"ApplicationStatus_new"
    END
  ),
  ALTER COLUMN "newStatus" TYPE "ApplicationStatus_new"
  USING (
    CASE "newStatus"::text
      WHEN 'INTERVIEWING' THEN 'INTERVIEWING'::"ApplicationStatus_new"
      WHEN 'ASSESSMENT' THEN 'INTERVIEWING'::"ApplicationStatus_new"
      WHEN 'INTERVIEW_SCHEDULED' THEN 'INTERVIEWING'::"ApplicationStatus_new"
      WHEN 'OFFER_RECEIVED' THEN 'SELECTED'::"ApplicationStatus_new"
      WHEN 'OFFER_ACCEPTED' THEN 'SELECTED'::"ApplicationStatus_new"
      WHEN 'REJECTED' THEN 'REJECTED'::"ApplicationStatus_new"
      WHEN 'WITHDRAWN' THEN 'REJECTED'::"ApplicationStatus_new"
      WHEN 'NO_RESPONSE' THEN 'REJECTED'::"ApplicationStatus_new"
      ELSE 'APPLIED'::"ApplicationStatus_new"
    END
  );

ALTER TYPE "ApplicationStatus" RENAME TO "ApplicationStatus_old";
ALTER TYPE "ApplicationStatus_new" RENAME TO "ApplicationStatus";
DROP TYPE "ApplicationStatus_old";

ALTER TABLE "JobApplication" ALTER COLUMN "status" SET DEFAULT 'APPLIED';

-- Update EmploymentType to non-null with FULL_TIME default
UPDATE "JobApplication" SET "employmentType" = 'FULL_TIME' WHERE "employmentType" IS NULL;
ALTER TABLE "JobApplication" ALTER COLUMN "employmentType" SET NOT NULL;
ALTER TABLE "JobApplication" ALTER COLUMN "employmentType" SET DEFAULT 'FULL_TIME';

-- Add coverLetter and statusUpdatedAt columns
ALTER TABLE "JobApplication" ADD COLUMN "coverLetter" TEXT;
ALTER TABLE "JobApplication" ADD COLUMN "statusUpdatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- Backfill statusUpdatedAt from latest status history entry or applicationDate
UPDATE "JobApplication" ja
SET "statusUpdatedAt" = COALESCE(
  (
    SELECT MAX(ash."changedAt")
    FROM "ApplicationStatusHistory" ash
    WHERE ash."applicationId" = ja."id"
  ),
  ja."applicationDate",
  ja."createdAt"
);

-- Drop unused indexes and columns
DROP INDEX IF EXISTS "JobApplication_userId_status_idx";
DROP INDEX IF EXISTS "JobApplication_userId_interviewDate_idx";
DROP INDEX IF EXISTS "JobApplication_userId_followUpDate_idx";

ALTER TABLE "JobApplication"
  DROP COLUMN IF EXISTS "salary",
  DROP COLUMN IF EXISTS "salaryCurrency",
  DROP COLUMN IF EXISTS "contactPerson",
  DROP COLUMN IF EXISTS "interviewDate",
  DROP COLUMN IF EXISTS "followUpDate";

-- Create new indexes
CREATE INDEX "JobApplication_userId_status_statusUpdatedAt_idx" ON "JobApplication"("userId", "status", "statusUpdatedAt");
CREATE INDEX "JobApplication_status_statusUpdatedAt_idx" ON "JobApplication"("status", "statusUpdatedAt");
CREATE INDEX "JobApplication_folderId_idx" ON "JobApplication"("folderId");
CREATE INDEX "JobApplication_resumeId_idx" ON "JobApplication"("resumeId");
