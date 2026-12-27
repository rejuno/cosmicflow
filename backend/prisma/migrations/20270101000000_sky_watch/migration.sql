-- O vigia do céu: os alertas da equipe, os pedidos de aviso dos clientes e a última verificação
ALTER TYPE "message_kind" ADD VALUE 'sky_alert';
ALTER TYPE "message_kind" ADD VALUE 'sky_improved';
ALTER TYPE "audit_kind" ADD VALUE 'alert_limit_changed';
ALTER TYPE "audit_kind" ADD VALUE 'alert_email_changed';

ALTER TABLE "workspaces" ADD COLUMN "alert_below" DECIMAL(3,1) NOT NULL DEFAULT 4,
                         ADD COLUMN "sky_checked_at" TIMESTAMPTZ(3);
-- Escrito à mão
ALTER TABLE "workspaces" ADD CONSTRAINT "workspaces_alert_below_range"
    CHECK ("alert_below" BETWEEN 1 AND 9);

CREATE TABLE "sky_alerts" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "night_id" UUID NOT NULL,
    "score" DECIMAL(3,1) NOT NULL,
    "people" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "workspace_id" UUID NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001'::uuid,

    CONSTRAINT "sky_alerts_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "sky_alerts_score_range" CHECK ("score" BETWEEN 0 AND 10)
);
CREATE UNIQUE INDEX "sky_alerts_workspace_id_id_key" ON "sky_alerts"("workspace_id", "id");
-- O mesmo alerta não sai duas vezes, mesmo com duas verificações ao mesmo tempo
CREATE UNIQUE INDEX "sky_alerts_night_id_score_key" ON "sky_alerts"("night_id", "score");
CREATE INDEX "sky_alerts_workspace_id_created_at_idx" ON "sky_alerts"("workspace_id", "created_at");

CREATE TABLE "sky_watches" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "night_id" UUID NOT NULL,
    "score_before" DECIMAL(3,1) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "score_after" DECIMAL(3,1),
    "notified_at" TIMESTAMPTZ(3),
    "workspace_id" UUID NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001'::uuid,

    CONSTRAINT "sky_watches_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "sky_watches_notified_complete" CHECK (("notified_at" IS NULL) = ("score_after" IS NULL))
);
CREATE UNIQUE INDEX "sky_watches_workspace_id_id_key" ON "sky_watches"("workspace_id", "id");
-- Um pedido esperando por pessoa e noite. Depois do aviso, dá para pedir de novo
CREATE UNIQUE INDEX "sky_watches_one_open" ON "sky_watches"("user_id", "night_id") WHERE (notified_at IS NULL);
CREATE INDEX "sky_watches_workspace_id_night_id_idx" ON "sky_watches"("workspace_id", "night_id");

ALTER TABLE "messages" ADD COLUMN "alert_id" UUID,
                       ADD COLUMN "watch_id" UUID;
CREATE UNIQUE INDEX "messages_user_id_alert_id_key" ON "messages"("user_id", "alert_id");
CREATE UNIQUE INDEX "messages_watch_id_key" ON "messages"("watch_id");

ALTER TABLE "sky_alerts" ADD CONSTRAINT "sky_alerts_workspace_id_fkey" FOREIGN KEY ("workspace_id") REFERENCES "workspaces"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "sky_alerts" ADD CONSTRAINT "sky_alerts_workspace_id_night_id_fkey" FOREIGN KEY ("workspace_id", "night_id") REFERENCES "nights"("workspace_id", "id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "sky_watches" ADD CONSTRAINT "sky_watches_workspace_id_fkey" FOREIGN KEY ("workspace_id") REFERENCES "workspaces"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "sky_watches" ADD CONSTRAINT "sky_watches_workspace_id_user_id_fkey" FOREIGN KEY ("workspace_id", "user_id") REFERENCES "users"("workspace_id", "id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "sky_watches" ADD CONSTRAINT "sky_watches_workspace_id_night_id_fkey" FOREIGN KEY ("workspace_id", "night_id") REFERENCES "nights"("workspace_id", "id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "messages" ADD CONSTRAINT "messages_workspace_id_alert_id_fkey" FOREIGN KEY ("workspace_id", "alert_id") REFERENCES "sky_alerts"("workspace_id", "id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "messages" ADD CONSTRAINT "messages_workspace_id_watch_id_fkey" FOREIGN KEY ("workspace_id", "watch_id") REFERENCES "sky_watches"("workspace_id", "id") ON DELETE CASCADE ON UPDATE CASCADE;
