# Patient Admission Specification

## Purpose

Gestiona la admisión clínica de pacientes, validando documentos de identidad según estándares regulatorios y vinculando coberturas vigentes de Entidades Promotoras de Salud (EPS).

## Requirements

### Requirement: Registro de Pacientes con Validación de Documento
El sistema DEBE permitir a los roles autorizados (`RECEPCIONISTA`, `ADMIN`) admitir y registrar pacientes validando el formato y unicidad de su documento de identidad según su tipo (`DNI`, `CE`, `PASAPORTE`, `TI`, `RC`).

#### Scenario: Admisión exitosa con DNI válido
- **WHEN** un usuario con rol `RECEPCIONISTA` envía el formulario de admisión con un DNI de 8 dígitos numéricos no registrado previamente y nombres completos
- **THEN** el sistema registra el paciente en la base de datos con estado activo y retorna el identificador único del paciente

#### Scenario: Rechazo por formato de documento inválido
- **WHEN** un usuario envía un documento de tipo `DNI` que contiene letras o no cumple con exactamente 8 dígitos
- **THEN** el sistema rechaza la operación, retorna un error de validación claro y no persiste datos

#### Scenario: Rechazo por documento duplicado
- **WHEN** se intenta registrar un paciente con un tipo y número de documento que ya existe en el sistema
- **THEN** el sistema bloquea la creación, retorna un error indicando que el documento ya está registrado y sugiere consultar el expediente existente

### Requirement: Asignación y Cobertura de EPS
El sistema DEBE permitir asignar y actualizar la Entidad Promotora de Salud (EPS) de un paciente, registrando el tipo de régimen (`CONTRIBUTIVO`, `SUBSIDIADO`, `PARTICULAR`, `PREPAGADA`), número de póliza/afiliación y estado de vigencia (`ACTIVO`, `INACTIVO`, `SUSPENDIDO`).

#### Scenario: Asignación de EPS con póliza activa
- **WHEN** el recepcionista selecciona una EPS válida del catálogo del sistema e ingresa un número de afiliación con vigencia `ACTIVO`
- **THEN** el sistema vincula la EPS al paciente y habilita la programación de citas bajo cobertura asegurada

#### Scenario: Asignación de paciente Particular
- **WHEN** el recepcionista selecciona cobertura tipo `PARTICULAR` (sin EPS externa)
- **THEN** el sistema asigna el régimen particular, eximiendo el requisito de número de póliza externo y estableciendo la tarifa plena por defecto

### Requirement: Búsqueda y Selección Rápida en Admisión
El sistema DEBE proporcionar a recepción y administración un mecanismo de búsqueda en tiempo real por número de documento, nombres o apellidos para localizar pacientes admitidos.

#### Scenario: Búsqueda por documento en recepción
- **WHEN** el recepcionista digita el número de documento de un paciente en el buscador de admisión o agenda
- **THEN** el sistema retorna coincidencias exactas y parciales mostrando nombre completo, EPS asignada y estado de afiliación

#### Scenario: Búsqueda sin coincidencias
- **WHEN** se ingresa un documento no registrado
- **THEN** el sistema notifica que no existen coincidencias y ofrece un acceso directo con 1 clic para admitir al nuevo paciente

### Requirement: Trazabilidad y Auditoría de Admisión
El sistema DEBE registrar de forma inmutable en el log de auditoría (`AuditLog`) cada alta de paciente y cada modificación en su estado de afiliación a EPS.

#### Scenario: Registro de auditoría en alta de paciente
- **WHEN** se completa la admisión de un nuevo paciente
- **THEN** el sistema genera un registro en `AuditLog` con la acción `ADMITIR_PACIENTE`, el ID del paciente, el usuario operador y timestamp exacto
