-- CreateEnum
CREATE TYPE "TipoDocumento" AS ENUM ('DNI', 'CE', 'PASAPORTE', 'TI', 'RC');

-- CreateEnum
CREATE TYPE "RegimenSalud" AS ENUM ('CONTRIBUTIVO', 'SUBSIDIADO', 'PARTICULAR', 'PREPAGADA');

-- CreateEnum
CREATE TYPE "EstadoAfiliacion" AS ENUM ('ACTIVO', 'INACTIVO', 'SUSPENDIDO');

-- DropIndex
DROP INDEX "pacientes_dni_key";

-- AlterTable
ALTER TABLE "pacientes" ADD COLUMN     "eps_id" TEXT,
ADD COLUMN     "estado_afiliacion" "EstadoAfiliacion" NOT NULL DEFAULT 'ACTIVO',
ADD COLUMN     "numero_afiliacion" TEXT,
ADD COLUMN     "regimen" "RegimenSalud" NOT NULL DEFAULT 'PARTICULAR',
ADD COLUMN     "tipo_documento" "TipoDocumento" NOT NULL DEFAULT 'DNI';

-- CreateTable
CREATE TABLE "eps" (
    "id" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "telefono_soporte" TEXT,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "eps_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "eps_codigo_key" ON "eps"("codigo");

-- CreateIndex
CREATE UNIQUE INDEX "eps_nombre_key" ON "eps"("nombre");

-- CreateIndex
CREATE INDEX "pacientes_eps_id_idx" ON "pacientes"("eps_id");

-- CreateIndex
CREATE UNIQUE INDEX "pacientes_tipo_documento_dni_key" ON "pacientes"("tipo_documento", "dni");

-- AddForeignKey
ALTER TABLE "pacientes" ADD CONSTRAINT "pacientes_eps_id_fkey" FOREIGN KEY ("eps_id") REFERENCES "eps"("id") ON DELETE SET NULL ON UPDATE CASCADE;

