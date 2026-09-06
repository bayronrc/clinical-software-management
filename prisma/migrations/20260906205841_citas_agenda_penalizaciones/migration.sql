-- CreateEnum
CREATE TYPE "MotivoPenalizacion" AS ENUM ('CANCELACION_TARDIA', 'NO_ASISTIO');

-- CreateEnum
CREATE TYPE "EstadoPenalizacion" AS ENUM ('PENDIENTE', 'PAGADO', 'EXONERADO');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "EstadoCita" ADD VALUE 'EN_SALA_DE_ESPERA';
ALTER TYPE "EstadoCita" ADD VALUE 'EN_ATENCION';
ALTER TYPE "EstadoCita" ADD VALUE 'NO_ASISTIO';

-- CreateTable
CREATE TABLE "servicios_config" (
    "id" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "duracion_minutos" INTEGER NOT NULL DEFAULT 15,
    "monto_penalizacion" DECIMAL(10,2) NOT NULL DEFAULT 5.00,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "servicios_config_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "penalizaciones" (
    "id" TEXT NOT NULL,
    "paciente_id" TEXT NOT NULL,
    "cita_id" TEXT,
    "monto" DECIMAL(10,2) NOT NULL,
    "motivo" "MotivoPenalizacion" NOT NULL,
    "estado" "EstadoPenalizacion" NOT NULL DEFAULT 'PENDIENTE',
    "resuelto_por_id" TEXT,
    "justificacion_exoneracion" TEXT,
    "fecha_resolucion" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "penalizaciones_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "servicios_config_nombre_key" ON "servicios_config"("nombre");

-- CreateIndex
CREATE UNIQUE INDEX "penalizaciones_cita_id_key" ON "penalizaciones"("cita_id");

-- CreateIndex
CREATE INDEX "penalizaciones_paciente_id_estado_idx" ON "penalizaciones"("paciente_id", "estado");

-- CreateIndex
CREATE INDEX "citas_medico_id_fecha_idx" ON "citas"("medico_id", "fecha");

-- AddForeignKey
ALTER TABLE "penalizaciones" ADD CONSTRAINT "penalizaciones_paciente_id_fkey" FOREIGN KEY ("paciente_id") REFERENCES "pacientes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "penalizaciones" ADD CONSTRAINT "penalizaciones_cita_id_fkey" FOREIGN KEY ("cita_id") REFERENCES "citas"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "penalizaciones" ADD CONSTRAINT "penalizaciones_resuelto_por_id_fkey" FOREIGN KEY ("resuelto_por_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
