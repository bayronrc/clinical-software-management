import "dotenv/config";
import assert from "node:assert";
import { prisma } from "../lib/prisma";
import { validarFormatoDocumento } from "../lib/validators/documentos";

async function runTests() {
  console.log("==================================================");
  console.log("🧪 INICIANDO SUITE: ADMISIÓN DE PACIENTES Y EPS");
  console.log("==================================================");

  // 1. Validación de Formato de Documentos
  console.log("\n📄 1. Validación de formatos de documento...");
  const dniValido = validarFormatoDocumento("DNI", "87654321");
  assert.strictEqual(dniValido.valido, true, "DNI de 8 dígitos debe ser válido");
  console.log("  ✅ PASS: DNI numérico de 8 dígitos es válido");

  const dniInvalidoLetras = validarFormatoDocumento("DNI", "8765432A");
  assert.strictEqual(dniInvalidoLetras.valido, false, "DNI con letras debe ser rechazado");
  console.log("  ✅ PASS: DNI con letras es rechazado correctamente");

  const dniInvalidoLongitud = validarFormatoDocumento("DNI", "1234567");
  assert.strictEqual(dniInvalidoLongitud.valido, false, "DNI de 7 dígitos debe ser rechazado");
  console.log("  ✅ PASS: DNI de longitud != 8 es rechazado");

  const ceValido = validarFormatoDocumento("CE", "CE12345678");
  assert.strictEqual(ceValido.valido, true, "CE de 10 caracteres alfanuméricos debe ser válido");
  console.log("  ✅ PASS: Carné de Extranjería es válido");

  const pasaporteValido = validarFormatoDocumento("PASAPORTE", "PAS998811");
  assert.strictEqual(pasaporteValido.valido, true, "Pasaporte debe ser válido");
  console.log("  ✅ PASS: Pasaporte alfanumérico es válido");

  // 2. Creación en Base de Datos y Prevención de Duplicados
  console.log("\n🛡️ 2. Persistencia en base de datos y prevención de duplicados...");
  const dniTest = "99887766";

  // Limpieza previa si existiera
  await prisma.paciente.deleteMany({
    where: { dni: dniTest },
  });

  const epsSanitas = await prisma.eps.findUnique({
    where: { codigo: "SANITAS" },
  });
  assert(epsSanitas, "EPS Sanitas debe existir en catálogo");

  const pacienteCreado = await prisma.paciente.create({
    data: {
      tipoDocumento: "DNI",
      dni: dniTest,
      nombre: "María",
      apellido: "Gómez",
      fechaNacimiento: new Date("1995-03-20"),
      genero: "FEMENINO",
      telefono: "+57 300 123 4567",
      epsId: epsSanitas.id,
      regimen: "CONTRIBUTIVO",
      numeroAfiliacion: "SAN-112233",
      estadoAfiliacion: "ACTIVO",
    },
  });

  assert(pacienteCreado.id, "Paciente debe tener ID generado");
  assert.strictEqual(pacienteCreado.dni, dniTest);
  console.log("  ✅ PASS: Paciente creado exitosamente con DNI y EPS Sanitas");

  // Intentar duplicar mismo tipo y número de documento
  let duplicateRejected = false;
  try {
    await prisma.paciente.create({
      data: {
        tipoDocumento: "DNI",
        dni: dniTest,
        nombre: "Otra",
        apellido: "Persona",
        fechaNacimiento: new Date("1992-01-01"),
        genero: "FEMENINO",
      },
    });
  } catch (error: any) {
    duplicateRejected = true;
    assert(
      error.code === "P2002",
      "Prisma debe retornar P2002 por violación de clave única compuesta"
    );
  }
  assert.strictEqual(duplicateRejected, true, "PostgreSQL debe rechazar documento duplicado");
  console.log("  ✅ PASS: Prevención de duplicados verificada (error P2002 capturado)");

  // 3. Documento idéntico pero diferente tipo
  console.log("\n🔀 3. Mismo número con diferente TipoDocumento...");
  const pacienteCe = await prisma.paciente.create({
    data: {
      tipoDocumento: "PASAPORTE",
      dni: dniTest,
      nombre: "Viajero",
      apellido: "Internacional",
      fechaNacimiento: new Date("1988-12-12"),
      genero: "MASCULINO",
      regimen: "PARTICULAR",
    },
  });
  assert(pacienteCe.id, "Debe permitirse el mismo número si el tipo es PASAPORTE");
  console.log("  ✅ PASS: Clave compuesta permite número idéntico con distinto tipo de documento");

  // Limpieza de prueba
  await prisma.paciente.deleteMany({
    where: { dni: dniTest },
  });

  console.log("\n==================================================");
  console.log("📊 RESULTADO ADMISIÓN: 8 PRUEBAS PASADAS, 0 FALLIDAS");
  console.log("==================================================");
}

runTests()
  .catch((e) => {
    console.error("❌ Fallo en las pruebas de admisión:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
