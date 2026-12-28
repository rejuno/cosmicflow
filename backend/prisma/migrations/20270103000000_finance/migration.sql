-- A reserva diz se tem um pagamento válido (decisão 0023). É uma cópia do que está em payments:
-- quem a mantém é o gatilho abaixo, nunca o servidor
ALTER TABLE "bookings" ADD COLUMN "paid" BOOLEAN NOT NULL DEFAULT false;

-- Vale também para a versão antiga do servidor, que ainda atende enquanto esta migração roda
CREATE FUNCTION keep_booking_paid() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  UPDATE "bookings" SET "paid" = EXISTS (
    SELECT 1 FROM "payments" WHERE "booking_id" = NEW."booking_id" AND "undone_at" IS NULL
  )
  WHERE "id" = NEW."booking_id";
  RETURN NULL;
END $$;

CREATE TRIGGER "payments_keep_booking_paid"
  AFTER INSERT OR UPDATE ON "payments"
  FOR EACH ROW EXECUTE FUNCTION keep_booking_paid();

UPDATE "bookings" SET "paid" = true
 WHERE EXISTS (
   SELECT 1 FROM "payments"
    WHERE "payments"."booking_id" = "bookings"."id" AND "payments"."undone_at" IS NULL
 );

-- Só as sem pagamento: quase toda reserva que passou está paga e fica de fora. O estado e a
-- presença são colunas, e não condição: o Prisma os envia como texto convertido, e o PostgreSQL
-- não usaria um índice que dependesse deles no WHERE
CREATE INDEX "bookings_unpaid" ON "bookings"("workspace_id", "status", "attendance") WHERE (NOT paid);
