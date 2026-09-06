## Context

Véase `proposal.md` y `specs/appointments-scheduling/spec.md` para la justificación de negocio y los requisitos de comportamiento.
El sistema actual cuenta con Next.js 16 (App Router), Prisma 7 con PostgreSQL, y una capa de Server Actions protegida mediante el wrapper `createProtectedAction` que valida Zod, RBAC y ABAC con inserción automática en `AuditLog`.

El modelo existente `Cita` almacena únicamente `fecha: DateTime` sin validación de duración, colisiones ni soporte para recepción y penalizaciones.

## Goals / Non-Goals

**Goals:**
- Extender el esquema de Prisma con los nuevos estados del ciclo de vida (`EN_SALA_DE_ESPERA`, `NO_ASISTIO`).
- Crear el modelo `ServicioConfig` con tarifas de penalización asociadas y el modelo `Penalizacion` vinculado a `Paciente` y `Cita`.
- Implementar prevención de colisiones a nivel base de datos mediante un índice único condicional de PostgreSQL para slots de 15 minutos.
- Desarrollar Server Actions tipadas para transiciones de estado, cálculo de ventanas de confirmación y cobro/exoneración de penalizaciones.
- Implementar el endpoint seguro `/api/cron/cierre-citas` para automatizar la detección de no-shows a las 23:59.

**Non-Goals:**
- Integración con pasarelas de pago externas (Stripe, MercadoPago). Los pagos se registran administrativamente en recepción.
- Recordatorios automáticos por SMS o WhatsApp (se planificará en una fase posterior).
- Citas con duración variable o multipropósito (se fijan rígidamente en 15 minutos).

## Decisions

### 1. Slots fijos de 15 minutos y prevención de solapamientos con índice único
- **Decisión**: Normalizar todas las citas a bloques de 15 minutos exactos (`00, 15, 30, 45`) y agregar un índice único condicional en PostgreSQL:
  ```sql
  CREATE UNIQUE INDEX "citas_medico_fecha_activa_idx" 
  ON "citas"("medico_id", "fecha") 
  WHERE "estado" NOT IN ('CANCELADA');
  ```
- **Alternativas consideradas**:
  - *Extensión PostgreSQL `btree_gist` con rangos de tiempo*: Descartada por complejidad innecesaria al ser slots de duración fija idéntica.
  - *Validación solo por software en Server Action*: Descartada porque deja expuesta la aplicación a condiciones de carrera concurrentes entre recepcionistas.

### 2. Modelo de datos para Penalizaciones y Tarifas por Servicio
- **Decisión**: Crear el modelo `ServicioConfig` para desacoplar las tarifas de penalización del código y el modelo `Penalizacion` con ciclo de vida `PENDIENTE`, `PAGADO`, `EXONERADO`:
  ```prisma
  model ServicioConfig {
    id                String   @id @default(cuid())
    nombre            String   @unique
    duracionMinutos   Int      @default(15) @map("duracion_minutos")
    montoPenalizacion Decimal  @default(5.00) @map("monto_penalizacion") @db.Decimal(10, 2)
    activo            Boolean  @default(true)
    createdAt         DateTime @default(now()) @map("created_at")
    updatedAt         DateTime @updatedAt @map("updated_at")

    @@map("servicios_config")
  }

  model Penalizacion {
    id                        String             @id @default(cuid())
    pacienteId                String             @map("paciente_id")
    paciente                  Paciente           @relation(fields: [pacienteId], references: [id], onDelete: Cascade)
    citaId                    String?            @unique @map("cita_id")
    cita                      Cita?              @relation(fields: [citaId], references: [id], onDelete: SetNull)
    monto                     Decimal            @db.Decimal(10, 2)
    motivo                    MotivoPenalizacion
    estado                    EstadoPenalizacion @default(PENDIENTE)
    resueltoPorId             String?            @map("resuelto_por_id")
    resueltoPor               User?              @relation(fields: [resueltoPorId], references: [id])
    justificacionExoneracion  String?            @map("justificacion_exoneracion")
    fechaResolucion           DateTime?          @map("fecha_resolucion")
    createdAt                 DateTime           @default(now()) @map("created_at")
    updatedAt                 DateTime           @updatedAt @map("updated_at")

    @@index([pacienteId, estado])
    @@map("penalizaciones")
  }

  enum MotivoPenalizacion {
    CANCELACION_TARDIA
    NO_ASISTIO
  }

  enum EstadoPenalizacion {
    PENDIENTE
    PAGADO
    EXONERADO
  }
  ```
- **Alternativas consideradas**:
  - *Campos embebidos en el modelo Cita*: Descartado porque un paciente puede tener múltiples penalizaciones acumuladas y se requiere historial de cobros/exoneraciones independiente.

### 3. Exoneración exclusiva para ADMIN y Cobro para RECEPCIONISTA
- **Decisión**: Integrar en `lib/auth/abac-rules.ts` la regla:
  ```typescript
  canExonerarPenalizacion(user: UserContext): boolean {
    return user.role === ROLES.ADMIN;
  }
  ```
  La recepción solo puede invocar la acción `cobrarPenalizacionAction`, mientras que `exonerarPenalizacionAction` valida que `user.role === 'ADMIN'` y exige el campo `justificacion` (mínimo 10 caracteres) para el `AuditLog`.

### 4. Automatización nocturna de No-Show
- **Decisión**: Endpoint `/api/cron/cierre-citas` protegido por header `Authorization: Bearer ${process.env.CRON_SECRET}` que ejecuta una transacción interactiva de Prisma para procesar citas no atendidas y emitir las penalizaciones en lote con registro en `AuditLog`.

## Risks / Trade-offs

- **[Riesgo: Huso horario en la regla del "mismo día"]** → *Mitigación*: Normalizar siempre las comparaciones a la zona horaria local de la clínica (o UTC configurado) para evitar que una cancelación a las 23:30 se considere día siguiente.
- **[Riesgo: Bloqueo de pacientes de urgencia por penalización]** → *Mitigación*: El rol `ADMIN` y `RECEPCIONISTA` tienen potestad en el agendamiento presencial para cobrar la multa en el acto o solicitar exoneración al admin sin perder la atención médica.
- **[Riesgo: Migración de base de datos con citas ya existentes]** → *Mitigación*: La adición de valores al enum `EstadoCita` en PostgreSQL (`ALTER TYPE ... ADD VALUE`) y los nuevos modelos son 100% retrocompatibles.

## Migration Plan

1. Actualizar `prisma/schema.prisma` con los nuevos enums, modelos y relaciones.
2. Ejecutar `npx prisma migrate dev --name citas_agenda_penalizaciones`.
3. Actualizar `prisma/seed.ts` para registrar los servicios iniciales con sus tarifas de penalización correspondientes.
4. Extender `lib/auth/permissions.ts` y `lib/auth/abac-rules.ts` con las reglas de agendamiento y penalizaciones.
5. Crear las Server Actions en `app/actions/citas.ts` y `app/actions/penalizaciones.ts`.
6. Implementar el endpoint del cron `/api/cron/cierre-citas`.
