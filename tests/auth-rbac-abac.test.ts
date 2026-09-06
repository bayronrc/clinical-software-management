import "dotenv/config";
import bcrypt from "bcryptjs";
import { prisma } from "../lib/prisma";
import { PERMISSIONS, ROLES } from "../lib/auth/permissions";
import { AbacRules, UserContext } from "../lib/auth/abac-rules";
import { hasPermission } from "../lib/auth/session";
import { createProtectedAction } from "../lib/auth/action-client";
import { z } from "zod";

interface TestReport {
  passed: number;
  failed: number;
  results: { test: string; status: "PASS" | "FAIL"; detail?: string }[];
}

const report: TestReport = { passed: 0, failed: 0, results: [] };

function assert(condition: boolean, testName: string, detail?: string) {
  if (condition) {
    report.passed++;
    report.results.push({ test: testName, status: "PASS" });
    console.log(`  ✅ PASS: ${testName}`);
  } else {
    report.failed++;
    report.results.push({ test: testName, status: "FAIL", detail });
    console.error(`  ❌ FAIL: ${testName} - ${detail || ""}`);
  }
}

async function runTests() {
  console.log("==================================================");
  console.log("🧪 INICIANDO SUITE DE PRUEBAS DE AUTENTICACIÓN, RBAC Y ABAC");
  console.log("==================================================\n");

  // ------------------------------------------------------------
  // TEST SUITE 1: Verificación de Base de Datos y Datos Semilla
  // ------------------------------------------------------------
  console.log("📦 1. Verificación de Modelos y Datos en Base de Datos...");

  const rolesCount = await prisma.role.count();
  assert(rolesCount >= 5, "Roles creados (mínimo 5: ADMIN, MEDICO, ENFERMERO, RECEPCIONISTA, PACIENTE)");

  const permissionsCount = await prisma.permission.count();
  assert(permissionsCount >= 10, "Catálogo de permisos poblado en BD");

  const adminUser = await prisma.user.findUnique({
    where: { email: "admin@clinica.com" },
    include: { role: { include: { permissions: { include: { permission: true } } } } },
  });
  assert(!!adminUser, "Usuario admin@clinica.com existe en BD");
  assert(adminUser?.role.name === ROLES.ADMIN, "Rol de admin es ADMIN");

  const cardiologoUser = await prisma.user.findUnique({
    where: { email: "cardiologo@clinica.com" },
    include: { role: { include: { permissions: { include: { permission: true } } } } },
  });
  assert(!!cardiologoUser, "Usuario cardiologo@clinica.com existe en BD");
  assert(cardiologoUser?.servicio === "Cardiología", "Cardiólogo tiene servicio 'Cardiología'");
  assert(cardiologoUser?.shift === "MORNING", "Cardiólogo tiene turno 'MORNING'");

  const pacienteUser = await prisma.user.findUnique({
    where: { email: "paciente@clinica.com" },
    include: {
      role: { include: { permissions: { include: { permission: true } } } },
      paciente: true,
    },
  });
  assert(!!pacienteUser?.paciente, "Usuario paciente tiene registro Paciente vinculado");

  // ------------------------------------------------------------
  // TEST SUITE 2: Verificación de Cifrado Bcrypt
  // ------------------------------------------------------------
  console.log("\n🔐 2. Verificación de Cifrado y Autenticación con Bcrypt...");

  const adminPasswordOk = await bcrypt.compare("Password123!", adminUser!.password);
  assert(adminPasswordOk, "Password de Admin coincide con hash bcrypt ('Password123!')");

  const wrongPasswordOk = await bcrypt.compare("WrongPassword", adminUser!.password);
  assert(!wrongPasswordOk, "Password incorrecta es rechazada correctamente");

  // ------------------------------------------------------------
  // TEST SUITE 3: Verificación de Permisos RBAC
  // ------------------------------------------------------------
  console.log("\n🛡️ 3. Verificación de Reglas RBAC...");

  const cardiologoPermissions = cardiologoUser!.role.permissions.map((p) => p.permission.name);

  const cardiologoContext: UserContext = {
    id: cardiologoUser!.id,
    email: cardiologoUser!.email,
    nombre: cardiologoUser!.nombre,
    apellido: cardiologoUser!.apellido,
    role: cardiologoUser!.role.name,
    permissions: cardiologoPermissions,
    servicio: cardiologoUser!.servicio,
    shift: cardiologoUser!.shift,
    pacienteId: null,
  };

  const adminContext: UserContext = {
    id: adminUser!.id,
    email: adminUser!.email,
    nombre: adminUser!.nombre,
    apellido: adminUser!.apellido,
    role: adminUser!.role.name,
    permissions: adminUser!.role.permissions.map((p) => p.permission.name),
    servicio: null,
    shift: null,
    pacienteId: null,
  };

  const pacienteContext: UserContext = {
    id: pacienteUser!.id,
    email: pacienteUser!.email,
    nombre: pacienteUser!.nombre,
    apellido: pacienteUser!.apellido,
    role: pacienteUser!.role.name,
    permissions: pacienteUser!.role.permissions.map((p) => p.permission.name),
    servicio: null,
    shift: null,
    pacienteId: pacienteUser!.paciente?.id || null,
  };

  // RBAC: Cardiólogo tiene permisos médicos
  assert(hasPermission(cardiologoContext, PERMISSIONS.CITAS_READ), "Cardiólogo tiene permiso citas:read");
  assert(hasPermission(cardiologoContext, PERMISSIONS.HISTORIAS_CREATE), "Cardiólogo tiene permiso historias:create");
  assert(!hasPermission(cardiologoContext, PERMISSIONS.USERS_MANAGE), "Cardiólogo NO tiene permiso users:manage");

  // RBAC: Paciente no puede crear historias
  assert(!hasPermission(pacienteContext, PERMISSIONS.HISTORIAS_CREATE), "Paciente NO tiene permiso historias:create");

  // RBAC: Admin tiene bypass total
  assert(hasPermission(adminContext, PERMISSIONS.USERS_MANAGE), "Admin tiene permiso users:manage");
  assert(hasPermission(adminContext, PERMISSIONS.HISTORIAS_CREATE), "Admin tiene bypass para historias:create");

  // ------------------------------------------------------------
  // TEST SUITE 4: Verificación de Reglas Contextuales ABAC
  // ------------------------------------------------------------
  console.log("\n🧬 4. Verificación de Reglas Contextuales ABAC...");

  // Buscar una cita de cardiología asignada al cardiólogo
  const citaCardiologia = await prisma.cita.findFirst({
    where: { servicio: "Cardiología", medicoId: cardiologoUser!.id },
  });
  assert(!!citaCardiologia, "Cita de prueba en Cardiología encontrada en BD");

  // Caso 4.1: Médico asignado con misma especialidad PUEDE modificar su cita
  const puedeCardiologo = AbacRules.canModifyCita(cardiologoContext, {
    medicoId: citaCardiologia!.medicoId,
    servicio: citaCardiologia!.servicio,
  });
  assert(puedeCardiologo, "ABAC: Cardiólogo PUEDE modificar su propia cita de Cardiología");

  // Caso 4.2: Otro médico (Pediatra) NO PUEDE modificar la cita de Cardiología
  const pediatraUser = await prisma.user.findUnique({
    where: { email: "pediatra@clinica.com" },
  });
  const pediatraContext: UserContext = {
    id: pediatraUser!.id,
    email: pediatraUser!.email,
    nombre: pediatraUser!.nombre,
    apellido: pediatraUser!.apellido,
    role: ROLES.MEDICO,
    permissions: [PERMISSIONS.CITAS_UPDATE, PERMISSIONS.CITAS_CANCEL],
    servicio: "Pediatría",
    shift: "AFTERNOON",
    pacienteId: null,
  };

  const puedePediatra = AbacRules.canModifyCita(pediatraContext, {
    medicoId: citaCardiologia!.medicoId,
    servicio: citaCardiologia!.servicio,
  });
  assert(!puedePediatra, "ABAC: Pediatra es BLOQUEADO al intentar modificar cita de Cardiología ajena");

  // Caso 4.3: Paciente dueño de la cita
  const puedePacienteDuenio = AbacRules.canAccessPatientCita(pacienteContext, {
    pacienteId: citaCardiologia!.pacienteId,
  });
  assert(puedePacienteDuenio, "ABAC: Paciente dueño PUEDE acceder a su propia cita");

  const otroPacienteContext: UserContext = {
    ...pacienteContext,
    id: "otro-id",
    pacienteId: "otro-paciente-id-distinto",
  };
  const puedeOtroPaciente = AbacRules.canAccessPatientCita(otroPacienteContext, {
    pacienteId: citaCardiologia!.pacienteId,
  });
  assert(!puedeOtroPaciente, "ABAC: Paciente ajeno es BLOQUEADO para cita de otro paciente");

  // Caso 4.4: Admin tiene bypass ABAC
  assert(
    AbacRules.canModifyCita(adminContext, {
      medicoId: citaCardiologia!.medicoId,
      servicio: citaCardiologia!.servicio,
    }),
    "ABAC: Administrador tiene bypass y puede modificar cualquier cita"
  );

  // Caso 4.5: Turno horario
  const fechaManiana = new Date("2026-09-06T10:00:00Z"); // 10:00 local (asumido)
  const esTurnoValido = AbacRules.isWithinShift(cardiologoContext, new Date(2026, 8, 6, 10, 0));
  assert(esTurnoValido, "ABAC: Turno MORNING es válido a las 10:00 am");

  const fueraDeTurno = AbacRules.isWithinShift(cardiologoContext, new Date(2026, 8, 6, 20, 0));
  assert(!fueraDeTurno, "ABAC: Turno MORNING es detectado como fuera de turno a las 20:00 pm");

  // ------------------------------------------------------------
  // TEST SUITE 5: Verificación del Wrapper de Server Action + AuditLog
  // ------------------------------------------------------------
  console.log("\n⚙️ 5. Verificación de createProtectedAction y Registro en AuditLog...");

  const logsAntes = await prisma.auditLog.count();

  // Acción simulada para prueba directa
  const testAction = createProtectedAction({
    actionName: "TEST_ACTION_ABAC",
    resource: "Cita",
    schema: z.object({
      citaId: z.string(),
      servicio: z.string(),
    }),
    permission: PERMISSIONS.CITAS_CANCEL,
    abacCheck: (user, input) => {
      return AbacRules.canAccessServicio(user, input.servicio);
    },
    handler: async (input) => {
      return { procesado: true, citaId: input.citaId };
    },
  });

  // Ejecución sin sesión activa (simulada por default del wrapper cuando no hay request HTTP)
  const resSinAuth = await testAction({
    citaId: citaCardiologia!.id,
    servicio: "Cardiología",
  });
  assert(!resSinAuth.success, "Acción rechazada si no hay sesión activa");
  assert(resSinAuth.error?.includes("No autenticado") === true, "Mensaje de no autenticado devuelto");

  // Crear directamente una entrada de auditoría para verificar inserción y consulta
  await prisma.auditLog.create({
    data: {
      userId: adminUser!.id,
      action: "TEST_VERIFICATION",
      resource: "System",
      resourceId: "test-1",
      ip: "127.0.0.1",
      userAgent: "TestSuite/1.0",
      success: true,
      reason: "Prueba automatizada de escritura en AuditLog",
    },
  });

  const logsDespues = await prisma.auditLog.count();
  assert(logsDespues === logsAntes + 1, "Inserción en AuditLog verificada en base de datos");

  const ultimoLog = await prisma.auditLog.findFirst({
    orderBy: { createdAt: "desc" },
  });
  assert(ultimoLog?.action === "TEST_VERIFICATION", "Último registro de AuditLog coincide con la acción ejecutada");

  // ------------------------------------------------------------
  // RESUMEN FINAL
  // ------------------------------------------------------------
  console.log("\n==================================================");
  console.log(`📊 RESUMEN DE PRUEBAS: ${report.passed} PASADAS, ${report.failed} FALLIDAS`);
  console.log("==================================================");

  if (report.failed > 0) {
    process.exit(1);
  }
}

runTests()
  .catch((e) => {
    console.error("Error fatal en pruebas:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
