-- O registro ganha as ações do balcão, e a agência também pode cancelar uma reserva
ALTER TYPE "audit_kind" ADD VALUE 'booking_made';
ALTER TYPE "audit_kind" ADD VALUE 'booking_cancelled';
ALTER TYPE "audit_kind" ADD VALUE 'payment_received';
ALTER TYPE "audit_kind" ADD VALUE 'payment_undone';
ALTER TYPE "audit_kind" ADD VALUE 'attendance_marked';
ALTER TYPE "audit_kind" ADD VALUE 'sheet_downloaded';
ALTER TYPE "cancel_reason" ADD VALUE 'agency';

CREATE TYPE "attendance" AS ENUM ('came', 'missed');
CREATE TYPE "payment_method" AS ENUM ('pix', 'card', 'cash');

ALTER TABLE "bookings" ADD COLUMN "attendance" "attendance";
-- Escrito à mão: quem cancelou não veio nem faltou
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_attendance_confirmed"
    CHECK ("attendance" IS NULL OR "status" = 'confirmed');

CREATE TABLE "payments" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "booking_id" UUID NOT NULL,
    "amount_cents" INTEGER NOT NULL,
    "method" "payment_method" NOT NULL,
    "received_by" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "undone_at" TIMESTAMPTZ(3),
    "undone_by" UUID,
    "workspace_id" UUID NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001'::uuid,

    CONSTRAINT "payments_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "payments_amount_positive" CHECK ("amount_cents" > 0),
    CONSTRAINT "payments_undone_complete" CHECK (("undone_at" IS NULL) = ("undone_by" IS NULL))
);

-- Cada reserva tem só um pagamento valendo
CREATE UNIQUE INDEX "payments_one_valid" ON "payments"("booking_id") WHERE (undone_at IS NULL);
CREATE INDEX "payments_workspace_id_booking_id_idx" ON "payments"("workspace_id", "booking_id");

ALTER TABLE "payments" ADD CONSTRAINT "payments_workspace_id_fkey" FOREIGN KEY ("workspace_id") REFERENCES "workspaces"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "payments" ADD CONSTRAINT "payments_workspace_id_booking_id_fkey" FOREIGN KEY ("workspace_id", "booking_id") REFERENCES "bookings"("workspace_id", "id") ON DELETE NO ACTION ON UPDATE CASCADE;
ALTER TABLE "payments" ADD CONSTRAINT "payments_workspace_id_received_by_fkey" FOREIGN KEY ("workspace_id", "received_by") REFERENCES "users"("workspace_id", "id") ON DELETE NO ACTION ON UPDATE CASCADE;
ALTER TABLE "payments" ADD CONSTRAINT "payments_workspace_id_undone_by_fkey" FOREIGN KEY ("workspace_id", "undone_by") REFERENCES "users"("workspace_id", "id") ON DELETE NO ACTION ON UPDATE CASCADE;

-- Escrito à mão: dinheiro não se apaga nem se corrige. A única mudança aceita é desfazer, uma vez.
-- A demonstração vencida se apaga inteira: aí o DELETE vem de dentro da chave estrangeira
CREATE FUNCTION "payments_only_undo"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF TG_OP = 'DELETE' AND pg_trigger_depth() > 1 THEN
        RETURN OLD;
    END IF;
    IF TG_OP = 'UPDATE' AND OLD.undone_at IS NULL AND NEW.undone_at IS NOT NULL
        AND (NEW.id, NEW.booking_id, NEW.amount_cents, NEW.method, NEW.received_by, NEW.created_at, NEW.workspace_id)
          = (OLD.id, OLD.booking_id, OLD.amount_cents, OLD.method, OLD.received_by, OLD.created_at, OLD.workspace_id) THEN
        RETURN NEW;
    END IF;
    RAISE EXCEPTION 'um pagamento só pode ser desfeito';
END;
$$;
CREATE TRIGGER "payments_only_undo" BEFORE UPDATE OR DELETE ON "payments"
    FOR EACH ROW EXECUTE FUNCTION "payments_only_undo"();

-- Escrito à mão: o que a busca de clientes compara, sem acento e sem maiúscula. O telefone entra
-- duas vezes: como foi escrito e só com os números. Quem calcula é o banco, então nunca desatualiza
ALTER TABLE "users" ADD COLUMN "search_text" TEXT GENERATED ALWAYS AS (
    translate(
        lower("name" || ' ' || "email" || ' ' || coalesce("phone", '') || ' ' || regexp_replace(coalesce("phone", ''), '\D', '', 'g')),
        'ÁÀÂÃÄÉÈÊËÍÌÎÏÓÒÔÕÖÚÙÛÜÇÑáàâãäéèêëíìîïóòôõöúùûüçñ',
        'aaaaaeeeeiiiiooooouuuucnaaaaaeeeeiiiiooooouuuucn'
    )
) STORED;
