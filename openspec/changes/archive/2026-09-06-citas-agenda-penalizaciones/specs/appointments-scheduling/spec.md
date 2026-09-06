## Purpose

Define las reglas de negocio, disponibilidad de agenda en bloques de 15 minutos, ciclo de vida de citas médicas, ventana de confirmación previa y sistema de cargos de penalización moderados por inasistencias o cancelaciones tardías.

## ADDED Requirements

### Requirement: Agenda en slots de 15 minutos y prevención de solapamientos
El sistema DEBE (SHALL) estructurar la disponibilidad de citas en bloques discretos de 15 minutos y GARANTIZAR que no existan dos citas activas asignadas al mismo médico en el mismo bloque horario.

#### Scenario: Creación exitosa en slot libre
- **WHEN** un usuario solicita una cita para un médico en un horario múltiplo de 15 minutos (ej. 09:15) y no existe otra cita activa en ese horario
- **THEN** el sistema registra la cita en estado PENDIENTE y reserva el slot

#### Scenario: Rechazo por colisión de horario
- **WHEN** un usuario intenta agendar una cita para un médico que ya tiene una cita activa (PENDIENTE o CONFIRMADA) en el mismo horario
- **THEN** el sistema rechaza la solicitud e informa que el horario no se encuentra disponible

---

### Requirement: Ventana de confirmación anticipada (48h a 24h)
El sistema DEBE (SHALL) exigir que las citas en estado PENDIENTE sean confirmadas entre 48 y 24 horas antes del horario programado. Si una cita no es confirmada al llegar a las 24 horas previas, el sistema DEBE (SHALL) cancelarla automáticamente liberando el slot sin penalización.

#### Scenario: Confirmación dentro de la ventana permitida
- **WHEN** el paciente o el personal de recepción confirma una cita cuando faltan entre 48 y 24 horas para su inicio
- **THEN** la cita cambia su estado a CONFIRMADA y el slot queda asegurado

#### Scenario: Expiración automática por falta de confirmación
- **WHEN** una cita permanece en estado PENDIENTE y faltan menos de 24 horas para su horario programado
- **THEN** el sistema cancela la cita automáticamente, libera el horario para otros pacientes y no genera ningún cargo de penalización

---

### Requirement: Política de cancelación y cargos de penalización
El sistema DEBE (SHALL) permitir la cancelación de citas aplicando o eximiendo cargos de penalización según la anticipación con la que se solicita y el servicio médico correspondiente.

#### Scenario: Cancelación con más de 24 horas de anticipación
- **WHEN** el paciente o recepción cancela una cita con más de 24 horas de antelación
- **THEN** la cita pasa al estado CANCELADA, el slot se libera inmediatamente y NO se genera penalización económica

#### Scenario: Cancelación tardía el mismo día de la cita
- **WHEN** se solicita la cancelación de una cita el mismo día calendario programado
- **THEN** el sistema pasa la cita a CANCELADA, libera el horario, y genera un registro de Penalización en estado PENDIENTE con el monto configurado para el servicio de la cita

---

### Requirement: Detección automática de inasistencia (No-Show)
El sistema DEBE (SHALL) ejecutar un proceso automatizado al finalizar la jornada que identifique las citas que quedaron en estado CONFIRMADA sin que el paciente haya realizado el check-in.

#### Scenario: Cierre nocturno de citas no asistidas
- **WHEN** se ejecuta el proceso de cierre diario a las 23:59 y existen citas en estado CONFIRMADA cuya fecha y hora ya transcurrió
- **THEN** el sistema cambia su estado a NO_ASISTIO y genera automáticamente una Penalización pendiente asociada al paciente con el monto del servicio

---

### Requirement: Control de bloqueo por penalizaciones y permisos de cobro/exoneración
El sistema DEBE (SHALL) restringir el agendamiento online a pacientes con deudas pendientes de penalización y DEBE (SHALL) reservar exclusivamente al rol ADMIN la potestad de exonerar dichas multas.

#### Scenario: Bloqueo de reserva online por penalización pendiente
- **WHEN** un paciente con al menos una penalización en estado PENDIENTE intenta reservar una cita desde el portal web
- **THEN** el sistema bloquea la acción y le notifica que debe regularizar su deuda en recepción

#### Scenario: Cobro en recepción
- **WHEN** un usuario con rol RECEPCIONISTA o ADMIN registra el pago de una penalización pendiente
- **THEN** el estado de la penalización cambia a PAGADO y se restablece la capacidad de agendar citas

#### Scenario: Exoneración de penalización exclusiva para ADMIN
- **WHEN** un usuario con rol ADMIN exonera una penalización indicando una justificación
- **THEN** la penalización pasa a estado EXONERADO registrando la justificación y el usuario responsable

#### Scenario: Intento de exoneración por RECEPCIONISTA bloqueado
- **WHEN** un usuario con rol RECEPCIONISTA intenta exonerar o perdonar una penalización
- **THEN** el sistema deniega la acción por falta de permisos RBAC/ABAC
