## 1. Modelo de Datos y Migración en Prisma (Issue #1)

- [x] 1.1 Definir en `prisma/schema.prisma` los enums `TipoDocumento`, `RegimenSalud`, `EstadoAfiliacion` y el modelo `Eps`. (Ref: [#1](https://github.com/bayronrc/clinical-software-management/issues/1))
- [x] 1.2 Actualizar el modelo `Paciente` con `tipoDocumento`, `epsId`, `numeroAfiliacion`, `regimen` y `estadoAfiliacion`, indexando `(tipoDocumento, dni)`. (Ref: [#1](https://github.com/bayronrc/clinical-software-management/issues/1))
- [x] 1.3 Ejecutar migración de Prisma `npx prisma migrate dev --name admision_pacientes_eps` y verificar la regeneración del cliente con `npx prisma generate`. (Ref: [#1](https://github.com/bayronrc/clinical-software-management/issues/1))
- [x] 1.4 Actualizar `prisma/seed.ts` para sembrar el catálogo de EPS (`Particular`, `Sanitas`, `Sura`, `Compensar`, `Nueva EPS`) y ejecutar `npx tsx prisma/seed.ts`. (Ref: [#1](https://github.com/bayronrc/clinical-software-management/issues/1))

## 2. Lógica de Dominio, Validadores y Server Actions (Issue #2)

- [x] 2.1 Crear utilitario de validación de documentos `lib/validators/documentos.ts` con reglas por tipo de documento (`DNI`, `CE`, `PASAPORTE`, `TI`, `RC`). (Ref: [#2](https://github.com/bayronrc/clinical-software-management/issues/2))
- [x] 2.2 Implementar Server Action `admitirPacienteAction` en `app/actions/pacientes.ts` con protección RBAC (`PERMISSIONS.PACIENTES_CREATE`), validación Zod y registro en `AuditLog`. (Ref: [#2](https://github.com/bayronrc/clinical-software-management/issues/2))
- [x] 2.3 Implementar Server Action `actualizarEpsPacienteAction` para modificar o desafiliar EPS con trazabilidad auditada. (Ref: [#2](https://github.com/bayronrc/clinical-software-management/issues/2))
- [x] 2.4 Implementar Server Action de búsqueda de pacientes `buscarPacientesAction` por documento o nombre con permisos de Recepción/Médico. (Ref: [#2](https://github.com/bayronrc/clinical-software-management/issues/2))

## 3. Pruebas Automatizadas de Integración (Issue #3)

- [x] 3.1 Crear archivo de pruebas `tests/admision-pacientes.test.ts` que valide:
  - Formato de DNI (8 dígitos), rechazo de letras o longitudes inválidas.
  - Formato de CE y Pasaporte.
  - Prevención de colisiones por documento duplicado en base de datos.
  - Asignación de EPS y cálculo de estado de vigencia.
  - Control de acceso RBAC (bloqueo para pacientes no autorizados, acceso para recepción). (Ref: [#3](https://github.com/bayronrc/clinical-software-management/issues/3))
- [x] 3.2 Ejecutar `npx tsx tests/admision-pacientes.test.ts` y verificar que todas las pruebas pasen al 100%. (Ref: [#3](https://github.com/bayronrc/clinical-software-management/issues/3))

## 4. Componentes UI de Admisión con shadcn y Geist (Issue #4)

- [x] 4.1 Crear modal/formulario de admisión `components/dashboard/admision-modal.tsx` con soporte para selección de tipo de documento, EPS, régimen y validaciones en tiempo real. (Ref: [#4](https://github.com/bayronrc/clinical-software-management/issues/4))
- [x] 4.2 Crear componente de búsqueda de pacientes `components/dashboard/pacientes-table.tsx` para listar pacientes admitidos, badges de EPS y estado de vigencia. (Ref: [#4](https://github.com/bayronrc/clinical-software-management/issues/4))
- [x] 4.3 Integrar el módulo de admisión en la barra de navegación lateral `components/clinical-app-sidebar.tsx` y en la vista principal `app/page.tsx` para el rol de Recepción y Admin. (Ref: [#4](https://github.com/bayronrc/clinical-software-management/issues/4))

## 5. Verificación Final de Calidad (Issue #5)

- [x] 5.1 Ejecutar `npx tsc --noEmit` y confirmar cero errores de tipado en TypeScript. (Ref: [#5](https://github.com/bayronrc/clinical-software-management/issues/5))
- [x] 5.2 Ejecutar la suite completa de pruebas `npm test` verificando cero regresiones. (Ref: [#5](https://github.com/bayronrc/clinical-software-management/issues/5))
- [x] 5.3 Ejecutar `npm run build` y verificar compilación limpia en Next.js Turbopack. (Ref: [#5](https://github.com/bayronrc/clinical-software-management/issues/5))
