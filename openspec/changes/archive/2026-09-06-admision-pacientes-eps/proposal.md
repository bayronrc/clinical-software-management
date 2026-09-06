## Why

Actualmente el sistema registra datos mínimos de pacientes vinculados a usuarios o citas, pero carece de un flujo formal de Admisión hospitalaria/ambulatoria. Esto ocasiona inconsistencias en la validación de documentos de identidad (DNI, CE, Pasaporte, etc.), carencia de categorización de cobertura en salud (EPS / Aseguradoras / Seguro Público / Particular) y falta de validación de vigencia del seguro previo a la generación de citas o atenciones clínicas.

Este módulo formaliza el proceso de admisión, asegurando integridad en los datos demográficos del paciente, validación estricta de documentos y auditoría de asignación y cambio de EPS.

## What Changes

- **Nuevo Catálogo y Entidad de EPS/Aseguradora**: Registro de EPS (Sanitas, EPS Sura, Compensar, Nueva EPS, Particular, etc.) con estado activo/inactivo y código institucional.
- **Ampliación del Modelo y Datos de Paciente**:
  - Soporte multi-tipo de documento: `DNI`, `CE` (Carné de Extranjería), `PASAPORTE`, `TI` (Tarjeta de Identidad), `RC` (Registro Civil).
  - Algoritmo de validación de formato por tipo de documento con prevención de duplicados.
  - Asignación de EPS titular, número de póliza/afiliación, tipo de régimen (Contributivo, Subsidiado, Particular, Prepagada) y estado de vigencia.
- **Flujo de Admisión y Registro de Pacientes en Recepción**:
  - Interfaz de admisión rápida para Recepcionistas y Administradores.
  - Búsqueda en tiempo real por documento o nombres con autocompletado en agenda de citas.
- **Validación Automática en Citas**:
  - Verificación de afiliación activa a EPS al agendar o confirmar cita médica.
- **Auditoría Inmutable de Admisión**:
  - Trazabilidad completa en `AuditLog` al registrar un nuevo paciente o actualizar su cobertura de EPS.

## Capabilities

### New Capabilities
- `patient-admission`: Registro formal de pacientes, validación de tipos y formatos de documento de identidad, y asignación/actualización de cobertura EPS con auditoría.

### Modified Capabilities
<!-- Ninguna especificación existente cambia sus requisitos core -->

## Impact

- **Modelos de Base de Datos**: Modificación de modelo `Paciente` (agregar `tipoDocumento`, relación con `Eps`, número de afiliación, estado de vigencia) y nuevo modelo `Eps`.
- **Servicios y Server Actions**: Nuevas acciones protegidas con RBAC/ABAC (`admitirPacienteAction`, `actualizarEpsPacienteAction`, `buscarPacientesAction`).
- **Interfaz de Usuario**: Nuevas pantallas y componentes con bloques shadcn (`Card`, `Dialog`, `Form`, `Table`, `Badge`, `Select`) para la estación de Admisión.
- **Control de Acceso**: Permisos `pacientes:create`, `pacientes:update`, `pacientes:read` restringidos a `RECEPCIONISTA` y `ADMIN`.
