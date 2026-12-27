-- O convite para a equipe
ALTER TYPE "message_kind" ADD VALUE 'team_invite';

-- O registro de quem mudou o quê
CREATE TYPE "audit_kind" AS ENUM ('nights_opened', 'night_changed', 'tour_changed', 'guide_invited', 'access_removed', 'access_restored');

CREATE TABLE "audit_log" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "actor_id" UUID NOT NULL,
    "kind" "audit_kind" NOT NULL,
    "details" JSONB NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "workspace_id" UUID NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001'::uuid,

    CONSTRAINT "audit_log_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "audit_log_workspace_id_created_at_idx" ON "audit_log"("workspace_id", "created_at");

ALTER TABLE "audit_log" ADD CONSTRAINT "audit_log_workspace_id_fkey" FOREIGN KEY ("workspace_id") REFERENCES "workspaces"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "audit_log" ADD CONSTRAINT "audit_log_workspace_id_actor_id_fkey" FOREIGN KEY ("workspace_id", "actor_id") REFERENCES "users"("workspace_id", "id") ON DELETE NO ACTION ON UPDATE CASCADE;

-- Escrito à mão: o registro só recebe linhas novas. Nem o nosso código consegue mudar ou apagar uma.
-- A exceção é a demonstração vencida, que se apaga inteira: aí o DELETE vem de dentro de outro
-- gatilho (a chave estrangeira), e a profundidade é maior que 1
CREATE FUNCTION "audit_log_only_grows"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF TG_OP = 'DELETE' AND pg_trigger_depth() > 1 THEN
        RETURN OLD;
    END IF;
    RAISE EXCEPTION 'audit_log só recebe linhas novas';
END;
$$;
CREATE TRIGGER "audit_log_only_grows" BEFORE UPDATE OR DELETE ON "audit_log"
    FOR EACH ROW EXECUTE FUNCTION "audit_log_only_grows"();
