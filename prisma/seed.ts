import bcrypt from "bcryptjs";
import { prisma } from "../lib/prisma";
import { PERMISSIONS, ROLES } from "../lib/auth/permissions";

async function main() {
  console.log("🌱 Iniciando seed de base de datos...");

  // 1. Crear permisos en la base de datos
  const permissionsList = Object.values(PERMISSIONS).map((permName) => ({
    name: permName,
    description: `Permiso para ${permName}`,
  }));

  for (const perm of permissionsList) {
    await prisma.permission.upsert({
      where: { name: perm.name },
      update: { description: perm.description },
      create: perm,
    });
  }
  console.log(`✅ ${permissionsList.length} Permisos creados/actualizados.`);

  // 2. Crear Roles
  const rolesData = [
    { name: ROLES.ADMIN, description: "Administrador con acceso total al sistema" },
    { name: ROLES.MEDICO, description: "Médico facultativo especialista" },
    { name: ROLES.ENFERMERO, description: "Personal de enfermería y triaje" },
    { name: ROLES.RECEPCIONISTA, description: "Atención al paciente y recepción" },
    { name: ROLES.PACIENTE, description: "Usuario paciente con acceso a su portal clínico" },
  ];

  const createdRoles: Record<string, { id: string; name: string }> = {};

  for (const r of rolesData) {
    const roleRecord = await prisma.role.upsert({
      where: { name: r.name },
      update: { description: r.description },
      create: r,
    });
    createdRoles[r.name] = roleRecord;
  }
  console.log("✅ Roles principales creados.");

  // 3. Asignar permisos a roles (RolePermissions)
  const allDbPermissions = await prisma.permission.findMany();
  const permMap = new Map(allDbPermissions.map((p) => [p.name, p.id]));

  const roleAssignments: Record<string, string[]> = {
    [ROLES.ADMIN]: Object.values(PERMISSIONS),
    [ROLES.MEDICO]: [
      PERMISSIONS.CITAS_READ,
      PERMISSIONS.CITAS_UPDATE,
      PERMISSIONS.CITAS_CANCEL,
      PERMISSIONS.HISTORIAS_READ,
      PERMISSIONS.HISTORIAS_CREATE,
      PERMISSIONS.HISTORIAS_UPDATE,
      PERMISSIONS.PACIENTES_READ,
    ],
    [ROLES.ENFERMERO]: [
      PERMISSIONS.CITAS_READ,
      PERMISSIONS.HISTORIAS_READ,
      PERMISSIONS.PACIENTES_READ,
    ],
    [ROLES.RECEPCIONISTA]: [
      PERMISSIONS.CITAS_READ,
      PERMISSIONS.CITAS_CREATE,
      PERMISSIONS.CITAS_UPDATE,
      PERMISSIONS.CITAS_CONFIRMAR,
      PERMISSIONS.CITAS_CHECKIN,
      PERMISSIONS.CITAS_CANCEL,
      PERMISSIONS.PACIENTES_READ,
      PERMISSIONS.PACIENTES_CREATE,
      PERMISSIONS.PACIENTES_UPDATE,
      PERMISSIONS.PENALIZACIONES_READ,
      PERMISSIONS.PENALIZACIONES_COBRAR,
    ],
    [ROLES.PACIENTE]: [
      PERMISSIONS.CITAS_READ,
      PERMISSIONS.CITAS_CONFIRMAR,
      PERMISSIONS.CITAS_CANCEL,
      PERMISSIONS.HISTORIAS_READ,
    ],
  };

  for (const [roleName, permissions] of Object.entries(roleAssignments)) {
    const roleId = createdRoles[roleName].id;
    for (const permName of permissions) {
      const permissionId = permMap.get(permName);
      if (permissionId) {
        await prisma.rolePermissions.upsert({
          where: {
            roleId_permissionId: {
              roleId,
              permissionId,
            },
          },
          update: {},
          create: {
            roleId,
            permissionId,
          },
        });
      }
    }
  }
  console.log("✅ Mapeo RolePermissions completado.");

  // 4. Crear Usuarios de prueba con contraseñas cifradas con bcrypt
  const defaultPassword = await bcrypt.hash("Password123!", 10);

  // Admin Demo
  await prisma.user.upsert({
    where: { email: "admin@clinica.com" },
    update: {},
    create: {
      email: "admin@clinica.com",
      password: defaultPassword,
      nombre: "Carlos",
      apellido: "Administrador",
      roleId: createdRoles[ROLES.ADMIN].id,
    },
  });

  // Médico 1: Cardiólogo (Turno Mañana)
  const cardiologo = await prisma.user.upsert({
    where: { email: "cardiologo@clinica.com" },
    update: {},
    create: {
      email: "cardiologo@clinica.com",
      password: defaultPassword,
      nombre: "Alejandro",
      apellido: "García",
      roleId: createdRoles[ROLES.MEDICO].id,
      servicio: "Cardiología",
      shift: "MORNING",
    },
  });

  // Médico 2: Pediatra (Turno Tarde)
  await prisma.user.upsert({
    where: { email: "pediatra@clinica.com" },
    update: {},
    create: {
      email: "pediatra@clinica.com",
      password: defaultPassword,
      nombre: "Beatriz",
      apellido: "López",
      roleId: createdRoles[ROLES.MEDICO].id,
      servicio: "Pediatría",
      shift: "AFTERNOON",
    },
  });

  // Recepcionista
  await prisma.user.upsert({
    where: { email: "recepcion@clinica.com" },
    update: {},
    create: {
      email: "recepcion@clinica.com",
      password: defaultPassword,
      nombre: "Diana",
      apellido: "Torres",
      roleId: createdRoles[ROLES.RECEPCIONISTA].id,
      servicio: "General",
      shift: "MORNING",
    },
  });

  // Paciente con cuenta vinculada y perfil clínico
  // 3.4 Catálogo de EPS / Aseguradoras
  const epsList = [
    { codigo: "PARTICULAR", nombre: "Atención Particular", telefonoSoporte: "1800-000-000" },
    { codigo: "SANITAS", nombre: "EPS Sanitas", telefonoSoporte: "018000-919100" },
    { codigo: "SURA", nombre: "EPS Sura", telefonoSoporte: "018000-519519" },
    { codigo: "COMPENSAR", nombre: "Compensar EPS", telefonoSoporte: "018000-915656" },
    { codigo: "NUEVA_EPS", nombre: "Nueva EPS", telefonoSoporte: "018000-954400" },
  ];

  const epsRecords: Record<string, { id: string; codigo: string }> = {};
  for (const item of epsList) {
    const record = await prisma.eps.upsert({
      where: { codigo: item.codigo },
      update: { nombre: item.nombre, telefonoSoporte: item.telefonoSoporte },
      create: item,
    });
    epsRecords[item.codigo] = record;
  }
  console.log("✅ Catálogo de EPS sembrado.");

  const pacienteUser = await prisma.user.upsert({
    where: { email: "paciente@clinica.com" },
    update: {},
    create: {
      email: "paciente@clinica.com",
      password: defaultPassword,
      nombre: "Juan",
      apellido: "Pérez",
      roleId: createdRoles[ROLES.PACIENTE].id,
    },
  });

  const pacienteRecord = await prisma.paciente.upsert({
    where: {
      tipoDocumento_dni_unique: {
        tipoDocumento: "DNI",
        dni: "12345678A",
      },
    },
    update: {
      userId: pacienteUser.id,
      epsId: epsRecords["SANITAS"].id,
      regimen: "CONTRIBUTIVO",
      numeroAfiliacion: "SAN-992100",
      estadoAfiliacion: "ACTIVO",
    },
    create: {
      tipoDocumento: "DNI",
      dni: "12345678A",
      nombre: "Juan",
      apellido: "Pérez",
      fechaNacimiento: new Date("1990-05-15"),
      genero: "MASCULINO",
      telefono: "+34 600 123 456",
      grupoSanguineo: "O+",
      alergias: "Penicilina",
      userId: pacienteUser.id,
      epsId: epsRecords["SANITAS"].id,
      regimen: "CONTRIBUTIVO",
      numeroAfiliacion: "SAN-992100",
      estadoAfiliacion: "ACTIVO",
    },
  });

  // 3.5 Crear Configuración de Servicios y Tarifas de Penalización
  const serviciosConfigData = [
    { nombre: "Medicina General", duracionMinutos: 15, montoPenalizacion: 5.0 },
    { nombre: "Cardiología", duracionMinutos: 15, montoPenalizacion: 10.0 },
    { nombre: "Pediatría", duracionMinutos: 15, montoPenalizacion: 5.0 },
    { nombre: "Oftalmología", duracionMinutos: 15, montoPenalizacion: 8.0 },
  ];

  for (const s of serviciosConfigData) {
    await prisma.servicioConfig.upsert({
      where: { nombre: s.nombre },
      update: {
        duracionMinutos: s.duracionMinutos,
        montoPenalizacion: s.montoPenalizacion,
      },
      create: s,
    });
  }
  console.log("✅ Servicios y tarifas de penalización configurados.");

  // Cita de ejemplo asignada al cardiólogo alineada a slot de 15 minutos (mañana a las 10:00 AM)
  const manianaSlot = new Date();
  manianaSlot.setDate(manianaSlot.getDate() + 1);
  manianaSlot.setHours(10, 0, 0, 0);

  const citaExistente = await prisma.cita.findFirst({
    where: { medicoId: cardiologo.id, fecha: manianaSlot },
  });

  if (!citaExistente) {
    await prisma.cita.create({
      data: {
        fecha: manianaSlot,
        motivo: "Revisión cardiológica anual",
        estado: "PENDIENTE",
        servicio: "Cardiología",
        medicoId: cardiologo.id,
        pacienteId: pacienteRecord.id,
      },
    });
  }

  console.log("✅ Usuarios demo y datos de prueba creados exitosamente:");
  console.log("   🔑 Password común para todos: Password123!");
  console.log("   - admin@clinica.com (ADMIN)");
  console.log("   - cardiologo@clinica.com (MEDICO - Cardiología - MORNING)");
  console.log("   - pediatra@clinica.com (MEDICO - Pediatría - AFTERNOON)");
  console.log("   - recepcion@clinica.com (RECEPCIONISTA)");
  console.log("   - paciente@clinica.com (PACIENTE - DNI 12345678A)");
}

main()
  .catch((e) => {
    console.error("❌ Error durante el seed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
