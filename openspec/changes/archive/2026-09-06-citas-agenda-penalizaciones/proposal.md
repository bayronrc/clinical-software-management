## Why

Actualmente el sistema clínico no cuenta con una gestión estructurada de agenda médica, control de solapamientos ni políticas de inasistencia (no-show). Esto provoca que los pacientes puedan agendar citas en cualquier horario arbitrario, arriesgando colisiones en la disponibilidad del profesional y ausentismo no gestionado que impacta negativamente en la productividad médica. Se requiere implementar una agenda en bloques discretos de 15 minutos, un flujo de confirmación previa (entre 48h y 24h antes) y un sistema de cargos de penalización moderados por servicio ante cancelaciones tardías (el mismo día) o inasistencias.

## What Changes

- **Slots regulares de 15 minutos**: Estandarización de las citas en bloques regulares alineados (00, 15, 30, 45) con prevención de solapamientos por médico y horario mediante restricción en base de datos.
- **Máquina de estados completa para citas**: Nuevos estados en el enum `EstadoCita`: `EN_SALA_DE_ESPERA` y `NO_ASISTIO` para cubrir el flujo de recepción y cierre de jornada.
- **Ventana de confirmación anticipada (48h - 24h)**: Regla de negocio que exige confirmar citas pendientes entre 2 días y 1 día antes; las citas no confirmadas a tiempo se auto-liberan sin multa.
- **Política de penalización moderada por servicio**:
  - Cancelación anticipada (> 24h): Sin penalización y liberación inmediata del slot.
  - Cancelación el mismo día: Genera cargo administrativo moderado según el catálogo de servicios.
  - Inasistencia (`NO_ASISTIO`): Cierre automático nocturno que detecta citas no atendidas y genera penalización asociada.
- **Gestión y control de penalizaciones**:
  - Modelo `Penalizacion` vinculado a paciente y cita.
  - Restricción en portal: Pacientes con penalizaciones pendientes no pueden agendar online.
  - Recepción registra el cobro presencial; **únicamente el rol `ADMIN`** puede exonerar penalizaciones.
- **Automatización de cierre nocturno**: Endpoint o job programado (`/api/cron/cierre-citas`) para procesar inasistencias sin requerir intervención manual de recepción.

## Capabilities

### New Capabilities
- `appointments-scheduling`: Gestión integral de agenda médica con slots de 15 minutos, confirmación anticipada, prevención de solapamientos, transiciones de estado clínico y sistema de cargos de penalización moderados por servicio.

### Modified Capabilities
<!-- No existen especificaciones previas en openspec/specs -->

## Impact

- **Base de datos (Prisma)**:
  - Modificación del enum `EstadoCita` (`EN_SALA_DE_ESPERA`, `NO_ASISTIO`).
  - Creación del modelo `ServicioConfig` (o adición de `montoPenalizacion` en la configuración de servicios).
  - Creación del modelo `Penalizacion`.
  - Índice único condicional para evitar citas solapadas por médico y hora.
- **Lógica de negocio y Server Actions**:
  - Server actions para confirmación, cancelación y check-in protegidas con `createProtectedAction`.
  - Endpoint seguro de cron para cierre diario de no-shows.
- **Permisos y ABAC**:
  - Nuevos permisos en catálogo (`penalizaciones:read`, `penalizaciones:cobrar`, `penalizaciones:exonerar`).
  - Regla ABAC exclusiva para que solo `ADMIN` pueda exonerar multas.
- **UI / Frontend**:
  - Vista de agenda/calendario para médicos y recepción.
  - Modal de alerta de penalización en recepción y flujo de cancelación con advertencia en el portal del paciente.
