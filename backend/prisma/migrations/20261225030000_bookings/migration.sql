-- CreateEnum
CREATE TYPE "booking_status" AS ENUM ('confirmed', 'awaiting_customer', 'choose_date', 'cancelled');

-- CreateTable
CREATE TABLE "bookings" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "night_id" UUID NOT NULL,
    "customer_id" UUID NOT NULL,
    "people" INTEGER NOT NULL,
    "unit_price_cents" INTEGER NOT NULL,
    "status" "booking_status" NOT NULL DEFAULT 'confirmed',
    "idempotency_key" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "workspace_id" UUID NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001'::uuid,

    CONSTRAINT "bookings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "bookings_workspace_id_night_id_idx" ON "bookings"("workspace_id", "night_id");

-- CreateIndex
CREATE UNIQUE INDEX "bookings_customer_id_idempotency_key_key" ON "bookings"("customer_id", "idempotency_key");

-- CreateIndex
CREATE UNIQUE INDEX "bookings_one_per_customer" ON "bookings"("customer_id", "night_id") WHERE (status = ANY (ARRAY['confirmed'::booking_status, 'awaiting_customer'::booking_status]));

-- CreateIndex
CREATE UNIQUE INDEX "nights_workspace_id_id_key" ON "nights"("workspace_id", "id");

-- AddForeignKey
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_workspace_id_fkey" FOREIGN KEY ("workspace_id") REFERENCES "workspaces"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_workspace_id_night_id_fkey" FOREIGN KEY ("workspace_id", "night_id") REFERENCES "nights"("workspace_id", "id") ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_workspace_id_customer_id_fkey" FOREIGN KEY ("workspace_id", "customer_id") REFERENCES "users"("workspace_id", "id") ON DELETE NO ACTION ON UPDATE CASCADE;

-- Escrito à mão: valores impossíveis
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_people_range" CHECK ("people" BETWEEN 1 AND 8);
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_price_positive" CHECK ("unit_price_cents" > 0);
