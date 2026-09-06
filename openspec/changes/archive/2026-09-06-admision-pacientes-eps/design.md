## Context

El sistema cuenta actualmente con un modelo `Paciente` en PostgreSQL (administrado con Prisma 7) que almacena `dni` como campo único obligatorio y cadenas de texto básicas. Se requiere evolucionar hacia un esquema robusto de Admisión que soporte múltiples tipos de documentos de identidad y vinculación con aseguradoras/EPS mediante un catálogo relacional normalizado, protegiendo todas las mutaciones con `createProtectedAction`, RBAC/ABAC y registro inmutable en `AuditLog`. Ver `proposal.md` para motivación de negocio.

## Goals / Non-Goals

**Goals:**
- Crear el modelo `Eps` en Prisma con catálogo inicial sembrado (`Sanitas`, `Sura`, `Compensar`, `Nueva EPS`, `Particular`).
- Ampliar `Paciente` con `tipoDocumento` (Enum: `DNI`, `CE`, `PASAPORTE`, `TI`, `RC`), `epsId` (FK opcional a `Eps`), `numeroAfiliacion`, `regimen` (Enum: `CONTRIBUTIVO`, `SUBSIDIADO`, `PARTICULAR`, `PREPAGADA`) y `estadoAfiliacion` (Enum: `ACTIVO`, `INACTIVO`, `SUSPENDIDO`).
- Diseñar funciones de validación de documento puras (regex y longitud por tipo de documento) integradas en esquemas Zod de entrada.
- Implementar Server Actions protegidas: `admitirPacienteAction`, `actualizarEpsPacienteAction` y `buscarPacientesAction`.
- Construir interfaz de admisión en recepción con componentes shadcn (`Dialog`, `Form`, `Input`, `Select`, `Badge`, `Card`) y Geist UI.

**Non-Goals:**
- Integración vía API en tiempo real con la base de datos nacional gubernamental de aseguramiento (BDUA / ADRES); el estado se valida a nivel de catálogo interno y registro del operador.
- Facturación electrónica y radicación de cuentas médicas RIPS (se abordará en un módulo posterior de liquidación).

## Decisions

### 1. Clave Única Compuesta para Documentos de Paciente
- **Decisión**: Cambiar la restricción de unicidad simple de `dni` a una clave compuesta o índice único en `(tipoDocumento, numeroDocumento)`. Para preservar compatibilidad hacia atrás con el código existente, `dni` se conservará como alias o se renombrará a `numeroDocumento` manteniendo `dni` mapeado.
- **Alternativas**: Dejar solo `dni` como string libre. *Descartada* porque pacientes extranjeros con Carné de Extranjería o menores con Tarjeta de Identidad podrían colisionar numéricamente.

### 2. Catálogo Normalizado de EPS vs. String Libre
- **Decisión**: Crear una tabla relacional `Eps` con `id`, `codigo`, `nombre`, `telefonoSoporte`, `activo`. El paciente almacena una clave foránea `epsId` hacia `Eps`.
- **Alternativas**: Guardar `eps: String` en la tabla paciente. *Descartada* porque impide generar estadísticas por aseguradora, reportes de cartera y control de tarifas homogéneo.

### 3. Validación de Documentos con Zod Refinements
- **Decisión**: En el esquema de validación de Server Action, aplicar `.superRefine()` para verificar reglas específicas por tipo:
  - `DNI`: exactamente 8 dígitos numéricos.
  - `CE`: alfanumérico entre 9 y 12 caracteres.
  - `PASAPORTE`: alfanumérico entre 6 y 16 caracteres.
  - `TI`: numérico entre 10 y 11 dígitos.
- **Alternativas**: Validar solo en el cliente. *Descartada* por seguridad y compliance clínico.

### 4. Componente de Admisión como Bloque Modal + Tab Dedicada
- **Decisión**: Integrar un botón "Admitir Paciente" en la barra de herramientas del dashboard y una pestaña/vista rápida en el sidebar con buscador predictivo y formulario modal accesible para Recepción.

## Risks / Trade-offs

- **[Riesgo] Migración de pacientes existentes sin EPS**: Los registros sembrados actualmente no tienen `epsId`.
  - *Mitigación*: En el script de seed/migración, crear la EPS "PARTICULAR" y asociarla por defecto a todos los pacientes existentes que no tengan cobertura especificada.
- **[Riesgo] Concurrencia al admitir pacientes con el mismo documento**: Dos recepcionistas registrando al mismo paciente simultáneamente.
  - *Mitigación*: Índice único compuesto a nivel de base de datos PostgreSQL; la transacción captura el código `P2002` de Prisma y devuelve un mensaje de error amigable.
