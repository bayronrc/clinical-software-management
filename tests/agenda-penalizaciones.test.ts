import "dotenv/config";
import { prisma } from "../lib/prisma";
import { AbacRules, UserContext } from "../lib/auth/abac-rules";
import { ROLES, PERMISSIONS } from "../lib/auth/permissions";

interface TestReport {
  passed: number;
  failed: number;
}

const report: TestReport = { passed: 0, failed: 0 };

function assert(condition: boolean, testName: string, detail?: string) {
  if (condition) {
    report.passed++;
    console.log(`  ✅ PASS: ${testName}`);
  } else {
    report.failed++;
    console.error(`  ❌ FAIL: ${testName} - ${detail || ""}`);
  }
}

async function runAgendaPenalizacionesTests() {
  console.log("==================================================");
  console.log("🧪 INICIANDO PRUEBAS: AGENDA, SLOTS Y PENALIZACIONES");
  console.log("==================================================\n");

  // Obtener usuarios base del seed
  const adminUser = await prisma.user.findUniqueOrThrow({
    where: { email: "admin@clinica.com" },
    include: { role: { include: { permissions: { include: { permission: true } } } } },
  });

  const cardiologo = await prisma.user.findUniqueOrThrow({
    where: { email: "cardiologo@clinica.com" },
    include: { role: { include: { permissions: { include: { permission: true } } } } },
  });

  const recepcionista = await prisma.user.findUniqueOrThrow({
    where: { email: "recepcion@clinica.com" },
    include: { role: { include: { permissions: { include: { permission: true } } } } },
  });

  const pacienteUser = await prisma.user.findUniqueOrThrow({
    where: { email: "paciente@clinica.com" },
    include: { paciente: true, role: { include: { permissions: { include: { permission: true } } } } },
  });

  const paciente = pacienteUser.paciente!;

  const adminContext: UserContext = {
    id: adminUser.id,
    email: adminUser.email,
    nombre: adminUser.nombre,
    apellido: adminUser.apellido,
    role: ROLES.ADMIN,
    permissions: adminUser.role.permissions.map((p) => p.permission.name),
  };

  const recepcionistaContext: UserContext = {
    id: recepcionista.id,
    email: recepcionista.email,
    nombre: recepcionista.nombre,
    apellido: recepcionista.apellido,
    role: ROLES.RECEPCIONISTA,
    permissions: recepcionista.role.permissions.map((p) => p.permission.name),
  };

  const pacienteContext: UserContext = {
    id: pacienteUser.id,
    email: pacienteUser.email,
    nombre: pacienteUser.nombre,
    apellido: pacienteUser.apellido,
    role: ROLES.PACIENTE,
    permissions: pacienteUser.role.permissions.map((p) => p.permission.name),
    pacienteId: paciente.id,
  };

  // ------------------------------------------------------------
  // TEST 1: Validación de slots de 15 minutos exactos
  // ------------------------------------------------------------
  console.log("⏰ 1. Validación matemática de slots de 15 minutos...");
  const slotValido = new Date("2026-09-10T10:15:00.000Z");
  assert(AbacRules.isValid15MinSlot(slotValido), "Slot 10:15:00 es válido");

  const slotInvalido = new Date("2026-09-10T10:17:00.000Z");
  assert(!AbacRules.isValid15MinSlot(slotInvalido), "Slot 10:17:00 es rechazado (no múltiplo de 15)");

  // ------------------------------------------------------------
  // TEST 2: Prevención de Colisiones de Horario (Índice Antisolapamiento)
  // ------------------------------------------------------------
  console.log("\n🛡️ 2. Prevención de colisiones por médico y horario...");
  const fechaColision = new Date("2026-10-15T09:00:00.000Z");

  // Limpiar posibles citas de pruebas previas en ese horario
  await prisma.cita.deleteMany({
    where: { medicoId: cardiologo.id, fecha: fechaColision },
  });

  // Crear primera cita activa
  const primeraCita = await prisma.cita.create({
    data: {
      medicoId: cardiologo.id,
      pacienteId: paciente.id,
      servicio: "Cardiología",
      fecha: fechaColision,
      motivo: "Consulta inicial",
      estado: "CONFIRMADA",
    },
  });
  assert(!!primeraCita.id, "Primera cita creada en slot 09:00 exitosamente");

  // Intentar crear segunda cita activa en el mismo horario para el mismo médico
  let colisionDetectada = false;
  try {
    await prisma.cita.create({
      data: {
        medicoId: cardiologo.id,
        pacienteId: paciente.id,
        servicio: "Cardiología",
        fecha: fechaColision,
        motivo: "Intento de cita duplicada",
        estado: "PENDIENTE",
      },
    });
  } catch (err: any) {
    // Código de violación de índice único en PostgreSQL/Prisma es P2002
    colisionDetectada = err.code === "P2002" || err.message.includes("citas_medico_fecha_activa_idx");
  }
  assert(colisionDetectada, "Colisión evitada: PostgreSQL rechazó insertar cita duplicada activa");

  // ------------------------------------------------------------
  // TEST 3: Cancelación limpia con anticipación (> 24h)
  // ------------------------------------------------------------
  console.log("\n📅 3. Cancelación anticipada sin penalización...");
  const fechaFutura = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000); // 5 días en el futuro
  fechaFutura.setMinutes(30, 0, 0);

  const citaFutura = await prisma.cita.create({
    data: {
      medicoId: cardiologo.id,
      pacienteId: paciente.id,
      servicio: "Cardiología",
      fecha: fechaFutura,
      motivo: "Revisión futura",
      estado: "PENDIENTE",
    },
  });

  const esCancelacionMismoDia = AbacRules.isSameDayCancellation(citaFutura.fecha, new Date());
  assert(!esCancelacionMismoDia, "Cancelación con 5 días de anticipación NO es mismo día");

  // Cancelar
  await prisma.cita.update({
    where: { id: citaFutura.id },
    data: { estado: "CANCELADA" },
  });

  const penalizacionesFutura = await prisma.penalizacion.findMany({
    where: { citaId: citaFutura.id },
  });
  assert(penalizacionesFutura.length === 0, "Cero penalizaciones generadas para cancelación con anticipación");

  // ------------------------------------------------------------
  // TEST 4: Cancelación tardía el mismo día con cargo por servicio
  // ------------------------------------------------------------
  console.log("\n⚠️ 4. Cancelación el mismo día con penalización por servicio...");
  const fechaMismoDia = new Date();
  fechaMismoDia.setHours(fechaMismoDia.getHours() + 2, 0, 0, 0); // 2 horas más tarde hoy

  const citaMismoDia = await prisma.cita.create({
    data: {
      medicoId: cardiologo.id,
      pacienteId: paciente.id,
      servicio: "Cardiología",
      fecha: fechaMismoDia,
      motivo: "Cita para hoy",
      estado: "CONFIRMADA",
    },
  });

  assert(AbacRules.isSameDayCancellation(citaMismoDia.fecha, new Date()), "Detección de cancelación el mismo día correcta");

  // Aplicar penalización usando la tarifa configurada para Cardiología ($10.00)
  const configCardio = await prisma.servicioConfig.findUniqueOrThrow({
    where: { nombre: "Cardiología" },
  });

  const penalizacionCreada = await prisma.penalizacion.create({
    data: {
      pacienteId: paciente.id,
      citaId: citaMismoDia.id,
      monto: configCardio.montoPenalizacion,
      motivo: "CANCELACION_TARDIA",
      estado: "PENDIENTE",
    },
  });

  assert(Number(penalizacionCreada.monto) === 10.0, "Penalización de Cardiología es de $10.00");
  assert(penalizacionCreada.estado === "PENDIENTE", "Estado inicial de penalización es PENDIENTE");

  // ------------------------------------------------------------
  // TEST 5: Permisos de Cobro y Exoneración (RBAC / ABAC)
  // ------------------------------------------------------------
  console.log("\n💳 5. Permisos de Cobro (Recepción) y Exoneración (Admin)...");

  // Recepción PUEDE cobrar
  assert(AbacRules.canCobrarPenalizacion(recepcionistaContext), "Recepcionista PUEDE cobrar penalización");

  // Recepción NO PUEDE exonerar
  assert(!AbacRules.canExonerarPenalizacion(recepcionistaContext), "Recepcionista NO PUEDE exonerar penalización");

  // Admin PUEDE exonerar
  assert(AbacRules.canExonerarPenalizacion(adminContext), "ADMIN PUEDE exonerar penalización");

  // Simular cobro en recepción
  const penalizacionCobrada = await prisma.penalizacion.update({
    where: { id: penalizacionCreada.id },
    data: {
      estado: "PAGADO",
      fechaResolucion: new Date(),
      resueltoPorId: recepcionista.id,
    },
  });
  assert(penalizacionCobrada.estado === "PAGADO", "Penalización cobrada exitosamente por recepción");

  // Crear otra penalización para probar exoneración con justificación por admin
  const penalizacionAExonerar = await prisma.penalizacion.create({
    data: {
      pacienteId: paciente.id,
      monto: 5.0,
      motivo: "CANCELACION_TARDIA",
      estado: "PENDIENTE",
    },
  });

  const penalizacionExonerada = await prisma.penalizacion.update({
    where: { id: penalizacionAExonerar.id },
    data: {
      estado: "EXONERADO",
      justificacionExoneracion: "Paciente presentó certificado de internación de urgencia",
      fechaResolucion: new Date(),
      resueltoPorId: adminUser.id,
    },
  });
  assert(penalizacionExonerada.estado === "EXONERADO", "Penalización exonerada por ADMIN");
  assert(!!penalizacionExonerada.justificacionExoneracion, "Justificación de exoneración registrada");

  // ------------------------------------------------------------
  // TEST 6: Ventana de Confirmación Anticipada (48h a 24h)
  // ------------------------------------------------------------
  console.log("\n⏳ 6. Ventana de Confirmación Anticipada...");
  const fechaDentroVentana = new Date(Date.now() + 36 * 60 * 60 * 1000); // 36 horas antes
  assert(AbacRules.canConfirmCita(pacienteContext, fechaDentroVentana), "Paciente PUEDE confirmar dentro de 48h-24h");

  const fechaMuyPronto = new Date(Date.now() + 72 * 60 * 60 * 1000); // 72 horas antes
  assert(!AbacRules.canConfirmCita(pacienteContext, fechaMuyPronto), "Paciente NO PUEDE confirmar con 72h de antelación (>48h)");

  // Recepcionista tiene bypass para confirmar siempre que sea futura
  assert(AbacRules.canConfirmCita(recepcionistaContext, fechaMuyPronto), "Recepcionista TIENE bypass para confirmar antes");

  // ------------------------------------------------------------
  // TEST 7: Cierre Automático de No-Show (Simulación de Cron)
  // ------------------------------------------------------------
  console.log("\n🌙 7. Detección automática de No-Show y Cierre de Citas...");
  // Cita que quedó en CONFIRMADA pero su hora ya pasó (hace 2 horas)
  const fechaPasada = new Date(Date.now() - 2 * 60 * 60 * 1000);
  fechaPasada.setMinutes(0, 0, 0);

  const citaNoShow = await prisma.cita.create({
    data: {
      medicoId: cardiologo.id,
      pacienteId: paciente.id,
      servicio: "Pediatría",
      fecha: fechaPasada,
      motivo: "Control no asistido",
      estado: "CONFIRMADA",
    },
  });

  // Simular lógica de cierre de cron
  const configPediatria = await prisma.servicioConfig.findUniqueOrThrow({
    where: { nombre: "Pediatría" },
  });

  await prisma.$transaction(async (tx) => {
    await tx.cita.update({
      where: { id: citaNoShow.id },
      data: { estado: "NO_ASISTIO" },
    });

    await tx.penalizacion.create({
      data: {
        pacienteId: paciente.id,
        citaId: citaNoShow.id,
        monto: configPediatria.montoPenalizacion,
        motivo: "NO_ASISTIO",
        estado: "PENDIENTE",
      },
    });
  });

  const citaVerificada = await prisma.cita.findUniqueOrThrow({ where: { id: citaNoShow.id } });
  assert(citaVerificada.estado === "NO_ASISTIO", "Cita abandonada pasa a NO_ASISTIO");

  const penalizacionNoShow = await prisma.penalizacion.findUniqueOrThrow({
    where: { citaId: citaNoShow.id },
  });
  assert(penalizacionNoShow.motivo === "NO_ASISTIO", "Penalización creada con motivo NO_ASISTIO");
  assert(Number(penalizacionNoShow.monto) === 5.0, "Tarifa aplicada es de Pediatría ($5.00)");

  // Limpieza de datos de prueba
  await prisma.penalizacion.deleteMany({
    where: { citaId: { in: [primeraCita.id, citaFutura.id, citaMismoDia.id, citaNoShow.id] } },
  });
  await prisma.penalizacion.deleteMany({
    where: { id: penalizacionAExonerar.id },
  });
  await prisma.cita.deleteMany({
    where: { id: { in: [primeraCita.id, citaFutura.id, citaMismoDia.id, citaNoShow.id] } },
  });

  console.log("\n==================================================");
  console.log(`📊 RESULTADO AGENDA: ${report.passed} PASADAS, ${report.failed} FALLIDAS`);
  console.log("==================================================");

  if (report.failed > 0) {
    process.exit(1);
  }
}

runAgendaPenalizacionesTests()
  .catch((e) => {
    console.error("Error en pruebas de agenda:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
