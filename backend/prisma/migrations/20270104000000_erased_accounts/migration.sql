-- Quando a pessoa apagou a própria conta. A linha fica, vazia, porque a reserva e o pagamento
-- antigos apontam para ela (decisão 0025)
ALTER TABLE "users" ADD COLUMN "erased_at" TIMESTAMPTZ(3);

-- O banco recusa uma conta "apagada" que ainda diz de quem era
ALTER TABLE "users" ADD CONSTRAINT "users_erased_is_empty" CHECK (
  "erased_at" IS NULL OR (
    "role" = 'customer'
    AND NOT "active"
    AND "name" = 'Conta apagada'
    AND "email" = 'apagada-' || "id"::text || '@conta.invalid'
    AND "phone" IS NULL
    AND "birth_date" IS NULL
    AND "city" IS NULL
    AND "emergency_contact_name" IS NULL
    AND "emergency_contact_phone" IS NULL
    AND "image" IS NULL
  )
);
