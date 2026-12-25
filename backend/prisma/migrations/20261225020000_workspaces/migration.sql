-- DropForeignKey
ALTER TABLE "nights" DROP CONSTRAINT "nights_guide_id_fkey";

-- DropForeignKey
ALTER TABLE "nights" DROP CONSTRAINT "nights_tour_id_fkey";

-- DropIndex
DROP INDEX "nights_night_date_idx";

-- DropIndex
DROP INDEX "tours_slug_key";

-- AlterTable
ALTER TABLE "nights" ADD COLUMN     "workspace_id" UUID NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001';

-- AlterTable
ALTER TABLE "tours" ADD COLUMN     "workspace_id" UUID NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001';

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "workspace_id" UUID NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001';

-- CreateTable
CREATE TABLE "workspaces" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "expires_at" TIMESTAMPTZ(3),

    CONSTRAINT "workspaces_pkey" PRIMARY KEY ("id")
);

-- Escrito à mão: a cópia principal. Precisa existir antes das chaves estrangeiras, porque tudo o que
-- já está no banco passa a ser dela, pelo valor padrão das colunas novas
INSERT INTO "workspaces" ("id") VALUES ('00000000-0000-4000-8000-000000000001');

-- CreateIndex
CREATE INDEX "workspaces_expires_at_idx" ON "workspaces"("expires_at");

-- CreateIndex
CREATE INDEX "nights_workspace_id_night_date_idx" ON "nights"("workspace_id", "night_date");

-- CreateIndex
CREATE UNIQUE INDEX "tours_workspace_id_slug_key" ON "tours"("workspace_id", "slug");

-- CreateIndex
CREATE UNIQUE INDEX "tours_workspace_id_id_key" ON "tours"("workspace_id", "id");

-- CreateIndex
CREATE UNIQUE INDEX "users_workspace_id_id_key" ON "users"("workspace_id", "id");

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_workspace_id_fkey" FOREIGN KEY ("workspace_id") REFERENCES "workspaces"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tours" ADD CONSTRAINT "tours_workspace_id_fkey" FOREIGN KEY ("workspace_id") REFERENCES "workspaces"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "nights" ADD CONSTRAINT "nights_workspace_id_fkey" FOREIGN KEY ("workspace_id") REFERENCES "workspaces"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "nights" ADD CONSTRAINT "nights_workspace_id_tour_id_fkey" FOREIGN KEY ("workspace_id", "tour_id") REFERENCES "tours"("workspace_id", "id") ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "nights" ADD CONSTRAINT "nights_workspace_id_guide_id_fkey" FOREIGN KEY ("workspace_id", "guide_id") REFERENCES "users"("workspace_id", "id") ON DELETE NO ACTION ON UPDATE CASCADE;

-- Escrito à mão: só a principal não vence, e ela nunca pode ganhar um prazo
ALTER TABLE "workspaces" ADD CONSTRAINT "workspaces_only_main_is_permanent"
    CHECK (("id" = '00000000-0000-4000-8000-000000000001') = ("expires_at" IS NULL));
