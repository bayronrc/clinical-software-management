## 1. Modelo de Datos y Migración de Base de Datos

- [x] 1.1 Actualizar `prisma/schema.prisma` agregando los estados `EN_SALA_DE_ESPERA` y `NO_ASISTIO` a `EstadoCita`, los modelos `ServicioConfig` y `Penalizacion`, y el índice único condicional de colisiones, verificando con `npx prisma validate`
- [x] 1.2 Ejecutar la migración de base de datos con `prisma migrate dev --name citas_agenda_penalizaciones` y verificar la creación de las tablas y tipos en PostgreSQL
- [x] 1.3 Regenerar el cliente de Prisma con `npm run db:generate` y verificar que los nuevos tipos existan en `lib/generated/prisma`
- [x] 1.4 Actualizar el script de seed en `prisma/seed.ts` para registrar los servicios iniciales con tarifas de penalización (Medicina General $5.00, Cardiología $10.00, Pediatría $5.00) y verificar con `npx prisma db seed`

## 2. Lógica de Permisos RBAC y Motor ABAC

- [x] 2.1 Agregar nuevos permisos en `lib/auth/permissions.ts` (`penalizaciones:read`, `penalizaciones:cobrar`, `penalizaciones:exonerar`, `citas:confirmar`, `citas:checkin`) y verificar que se exporten correctamente
- [x] 2.2 Implementar reglas ABAC en `lib/auth/abac-rules.ts` para validar slots de 15 minutos, la ventana de confirmación (48h a 24h), detección de cancelación el mismo día y la regla exclusiva de que solo `ADMIN` puede exonerar penalizaciones

## 3. Server Actions de Citas y Penalizaciones

- [x] 3.1 Actualizar las Server Actions de citas en `app/actions/citas.ts` para incluir validación de slots de 15 min, confirmación anticipada y generación automática de penalización en cancelaciones el mismo día
- [x] 3.2 Crear las Server Actions de penalizaciones en `app/actions/penalizaciones.ts` (`cobrarPenalizacionAction`, `exonerarPenalizacionAction`, `obtenerPenalizacionesPacienteAction`) usando `createProtectedAction` y verificar el registro de auditoría
- [x] 3.3 Implementar la regla de bloqueo de agendamiento en `crearCitaAction` si el paciente tiene penalizaciones pendientes

## 4. Automatización del Cierre Nocturno (No-Show)

- [x] 4.1 Crear el endpoint de API de Cron en `app/api/cron/cierre-citas/route.ts` protegido por token `CRON_SECRET` que procese citas no atendidas pasándolas a `NO_ASISTIO` y creando penalizaciones
- [x] 4.2 Probar la ejecución del cron mediante una llamada HTTP curl/fetch simulada y verificar la actualización en base de datos y la entrada en `AuditLog`

## 5. Pruebas y Verificación Integral

- [x] 5.1 Crear una suite de pruebas automatizadas en `tests/agenda-penalizaciones.test.ts` que valide: colisión de slots, cancelación con/sin multa, cobro en recepción, intento de exoneración bloqueado a recepcionista y permitido a admin
- [x] 5.2 Ejecutar `npm test` y verificar que todas las pruebas pasen con 100% de éxito
- [x] 5.3 Ejecutar `npm run build` para garantizar que la compilación de producción de Next.js esté libre de errores de tipos
