-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "role" AS ENUM ('customer', 'guide', 'owner');

-- CreateEnum
CREATE TYPE "night_status" AS ENUM ('open', 'cancelled');

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "role" "role" NOT NULL DEFAULT 'customer',
    "active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "places" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "latitude" DECIMAL(8,5) NOT NULL,
    "longitude" DECIMAL(8,5) NOT NULL,

    CONSTRAINT "places_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tours" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "place_id" UUID NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "price_cents" INTEGER NOT NULL,
    "default_seats" INTEGER NOT NULL,
    "duration_minutes" INTEGER NOT NULL,

    CONSTRAINT "tours_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "nights" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tour_id" UUID NOT NULL,
    "guide_id" UUID NOT NULL,
    "night_date" DATE NOT NULL,
    "starts_at" TIMESTAMPTZ(3) NOT NULL,
    "seats" INTEGER NOT NULL,
    "status" "night_status" NOT NULL DEFAULT 'open',

    CONSTRAINT "nights_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "places_slug_key" ON "places"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "tours_slug_key" ON "tours"("slug");

-- CreateIndex
CREATE INDEX "tours_place_id_idx" ON "tours"("place_id");

-- CreateIndex
CREATE INDEX "nights_night_date_idx" ON "nights"("night_date");

-- CreateIndex
CREATE UNIQUE INDEX "nights_one_per_guide" ON "nights"("guide_id", "night_date") WHERE (status = 'open'::night_status);

-- CreateIndex
CREATE UNIQUE INDEX "nights_one_per_tour" ON "nights"("tour_id", "night_date") WHERE (status = 'open'::night_status);

-- AddForeignKey
ALTER TABLE "tours" ADD CONSTRAINT "tours_place_id_fkey" FOREIGN KEY ("place_id") REFERENCES "places"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "nights" ADD CONSTRAINT "nights_tour_id_fkey" FOREIGN KEY ("tour_id") REFERENCES "tours"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "nights" ADD CONSTRAINT "nights_guide_id_fkey" FOREIGN KEY ("guide_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Daqui para baixo, escrito à mão: o Prisma ainda não sabe descrever estas regras no schema.

-- O e-mail fica sempre em minúsculas. Sem isto, Ana@x.com e ana@x.com seriam duas contas
ALTER TABLE "users" ADD CONSTRAINT "users_email_lowercase" CHECK ("email" = lower("email"));

ALTER TABLE "places" ADD CONSTRAINT "places_latitude_range" CHECK ("latitude" BETWEEN -90 AND 90);
ALTER TABLE "places" ADD CONSTRAINT "places_longitude_range" CHECK ("longitude" BETWEEN -180 AND 180);

ALTER TABLE "tours" ADD CONSTRAINT "tours_price_positive" CHECK ("price_cents" > 0);
ALTER TABLE "tours" ADD CONSTRAINT "tours_seats_range" CHECK ("default_seats" BETWEEN 1 AND 30);
ALTER TABLE "tours" ADD CONSTRAINT "tours_duration_positive" CHECK ("duration_minutes" > 0);

ALTER TABLE "nights" ADD CONSTRAINT "nights_seats_range" CHECK ("seats" BETWEEN 1 AND 30);

-- A data e o horário precisam combinar, no fuso da agência. A noite vai do meio-dia ao
-- meio-dia seguinte: por isso, tirar 12 horas do horário tem que dar a data da noite
ALTER TABLE "nights" ADD CONSTRAINT "nights_date_matches_start"
    CHECK ((("starts_at" AT TIME ZONE 'America/Sao_Paulo') - INTERVAL '12 hours')::date = "night_date");

-- O Prisma envia os horários em UTC, mas sem dizer o fuso. Se o banco estivesse no fuso de
-- Brasília, guardaria tudo com 3 horas de erro. Aqui o banco inteiro passa a usar UTC
DO $$
BEGIN
    EXECUTE format('ALTER DATABASE %I SET timezone TO ''UTC''', current_database());
END
$$;
