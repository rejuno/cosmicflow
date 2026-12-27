-- O trabalho do guia: relatório, preparo, folgas e pedidos de troca
CREATE TYPE "real_sky" AS ENUM ('clear', 'some_clouds', 'many_clouds', 'closed');

CREATE TYPE "swap_outcome" AS ENUM ('accepted', 'refused', 'withdrawn', 'night_cancelled');

ALTER TYPE "audit_kind" ADD VALUE 'swap_requested';
ALTER TYPE "audit_kind" ADD VALUE 'swap_withdrawn';
ALTER TYPE "audit_kind" ADD VALUE 'swap_refused';
ALTER TYPE "audit_kind" ADD VALUE 'day_off_marked';
ALTER TYPE "audit_kind" ADD VALUE 'day_off_removed';
ALTER TYPE "audit_kind" ADD VALUE 'report_sent';

ALTER TYPE "message_kind" ADD VALUE 'swap_requested';
ALTER TYPE "message_kind" ADD VALUE 'swap_accepted';
ALTER TYPE "message_kind" ADD VALUE 'swap_refused';
ALTER TYPE "message_kind" ADD VALUE 'night_assigned';
ALTER TYPE "message_kind" ADD VALUE 'night_updated';

ALTER TABLE "messages" ADD COLUMN     "night_id" UUID,
ADD COLUMN     "swap_id" UUID;

CREATE TABLE "night_reports" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "night_id" UUID NOT NULL,
    "author_id" UUID NOT NULL,
    "sky" "real_sky" NOT NULL,
    "seen" TEXT NOT NULL,
    "issue" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "workspace_id" UUID NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001'::uuid,

    CONSTRAINT "night_reports_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "night_prep_items" (
    "night_id" UUID NOT NULL,
    "item" TEXT NOT NULL,
    "workspace_id" UUID NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001'::uuid,

    CONSTRAINT "night_prep_items_pkey" PRIMARY KEY ("night_id","item")
);

CREATE TABLE "days_off" (
    "guide_id" UUID NOT NULL,
    "date" DATE NOT NULL,
    "workspace_id" UUID NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001'::uuid,

    CONSTRAINT "days_off_pkey" PRIMARY KEY ("guide_id","date")
);

CREATE TABLE "swap_requests" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "night_id" UUID NOT NULL,
    "guide_id" UUID NOT NULL,
    "reason" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "closed_at" TIMESTAMPTZ(3),
    "outcome" "swap_outcome",
    "workspace_id" UUID NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001'::uuid,

    CONSTRAINT "swap_requests_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "night_reports_night_id_key" ON "night_reports"("night_id");

CREATE UNIQUE INDEX "night_reports_workspace_id_night_id_key" ON "night_reports"("workspace_id", "night_id");

CREATE INDEX "night_prep_items_workspace_id_idx" ON "night_prep_items"("workspace_id");

CREATE INDEX "days_off_workspace_id_idx" ON "days_off"("workspace_id");

CREATE INDEX "swap_requests_workspace_id_night_id_idx" ON "swap_requests"("workspace_id", "night_id");

CREATE UNIQUE INDEX "swap_requests_workspace_id_id_key" ON "swap_requests"("workspace_id", "id");

CREATE UNIQUE INDEX "swap_requests_one_open" ON "swap_requests"("night_id") WHERE (closed_at IS NULL);

CREATE INDEX "messages_workspace_id_night_id_idx" ON "messages"("workspace_id", "night_id");

CREATE UNIQUE INDEX "messages_swap_id_user_id_kind_key" ON "messages"("swap_id", "user_id", "kind");

ALTER TABLE "night_reports" ADD CONSTRAINT "night_reports_workspace_id_fkey" FOREIGN KEY ("workspace_id") REFERENCES "workspaces"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "night_reports" ADD CONSTRAINT "night_reports_workspace_id_night_id_fkey" FOREIGN KEY ("workspace_id", "night_id") REFERENCES "nights"("workspace_id", "id") ON DELETE NO ACTION ON UPDATE CASCADE;

ALTER TABLE "night_reports" ADD CONSTRAINT "night_reports_workspace_id_author_id_fkey" FOREIGN KEY ("workspace_id", "author_id") REFERENCES "users"("workspace_id", "id") ON DELETE NO ACTION ON UPDATE CASCADE;

ALTER TABLE "night_prep_items" ADD CONSTRAINT "night_prep_items_workspace_id_fkey" FOREIGN KEY ("workspace_id") REFERENCES "workspaces"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "night_prep_items" ADD CONSTRAINT "night_prep_items_workspace_id_night_id_fkey" FOREIGN KEY ("workspace_id", "night_id") REFERENCES "nights"("workspace_id", "id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "days_off" ADD CONSTRAINT "days_off_workspace_id_fkey" FOREIGN KEY ("workspace_id") REFERENCES "workspaces"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "days_off" ADD CONSTRAINT "days_off_workspace_id_guide_id_fkey" FOREIGN KEY ("workspace_id", "guide_id") REFERENCES "users"("workspace_id", "id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "swap_requests" ADD CONSTRAINT "swap_requests_workspace_id_fkey" FOREIGN KEY ("workspace_id") REFERENCES "workspaces"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "swap_requests" ADD CONSTRAINT "swap_requests_workspace_id_night_id_fkey" FOREIGN KEY ("workspace_id", "night_id") REFERENCES "nights"("workspace_id", "id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "swap_requests" ADD CONSTRAINT "swap_requests_workspace_id_guide_id_fkey" FOREIGN KEY ("workspace_id", "guide_id") REFERENCES "users"("workspace_id", "id") ON DELETE NO ACTION ON UPDATE CASCADE;

ALTER TABLE "messages" ADD CONSTRAINT "messages_workspace_id_swap_id_fkey" FOREIGN KEY ("workspace_id", "swap_id") REFERENCES "swap_requests"("workspace_id", "id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "messages" ADD CONSTRAINT "messages_workspace_id_night_id_fkey" FOREIGN KEY ("workspace_id", "night_id") REFERENCES "nights"("workspace_id", "id") ON DELETE CASCADE ON UPDATE CASCADE;

