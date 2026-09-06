import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { StatCards } from "@/components/dashboard/stat-cards";
import { AgendaTable } from "@/components/dashboard/agenda-table";
import { PenalizacionesPanel } from "@/components/dashboard/penalizaciones-panel";
import { AuditFeed } from "@/components/dashboard/audit-feed";
import { PacientesTable } from "@/components/dashboard/pacientes-table";

export default async function HomePage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  // 1. Filtrado de citas según rol y ABAC
  const citasWhere: Record<string, any> = {};
  if (user.role === "MEDICO") {
    citasWhere.OR = [{ medicoId: user.id }, { servicio: user.servicio || "" }];
  } else if (user.role === "PACIENTE" && user.pacienteId) {
    citasWhere.pacienteId = user.pacienteId;
  }

  const citas = await prisma.cita.findMany({
    where: citasWhere,
    orderBy: { fecha: "asc" },
    include: {
      medico: { select: { id: true, nombre: true, apellido: true } },
      paciente: { select: { id: true, nombre: true, apellido: true } },
    },
  });

  // 2. Filtrado de penalizaciones según rol
  const penalizacionesWhere: Record<string, any> = {};
  if (user.role === "PACIENTE" && user.pacienteId) {
    penalizacionesWhere.pacienteId = user.pacienteId;
  }

  const penalizacionesRaw = await prisma.penalizacion.findMany({
    where: penalizacionesWhere,
    orderBy: { createdAt: "desc" },
    include: {
      paciente: {
        select: { id: true, nombre: true, apellido: true, dni: true },
      },
    },
  });

  const penalizaciones = penalizacionesRaw.map((p) => ({
    id: p.id,
    monto: Number(p.monto),
    motivo: p.motivo,
    estado: p.estado,
    justificacionExoneracion: p.justificacionExoneracion,
    createdAt: p.createdAt,
    paciente: p.paciente,
  }));

  // 3. Métricas
  const totalCitas = citas.length;
  const enSala = citas.filter((c) => c.estado === "EN_SALA_DE_ESPERA").length;
  const confirmadas = citas.filter((c) => c.estado === "CONFIRMADA").length;
  const realizadas = citas.filter((c) => c.estado === "REALIZADA").length;
  const totalPenalizacionesMonto = penalizaciones
    .filter((p) => p.estado === "PENDIENTE")
    .reduce((sum, p) => sum + p.monto, 0);

  // 4. Auditoría para Admin
  let auditLogs: any[] = [];
  if (user.role === "ADMIN") {
    auditLogs = await prisma.auditLog.findMany({
      take: 10,
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: { email: true, nombre: true, apellido: true } },
      },
    });
  }

  // 5. Padrón de Pacientes para Recepción, Médicos y Admin
  let initialPacientes: any[] = [];
  if (user.role !== "PACIENTE") {
    const rawPacientes = await prisma.paciente.findMany({
      take: 10,
      orderBy: { createdAt: "desc" },
      include: {
        eps: { select: { id: true, nombre: true, codigo: true } },
      },
    });

    initialPacientes = rawPacientes.map((p) => ({
      id: p.id,
      tipoDocumento: p.tipoDocumento,
      dni: p.dni,
      nombre: p.nombre,
      apellido: p.apellido,
      telefono: p.telefono,
      eps: p.eps?.nombre || "PARTICULAR",
      regimen: p.regimen,
      estadoAfiliacion: p.estadoAfiliacion,
      numeroAfiliacion: p.numeroAfiliacion,
    }));
  }

  return (
    <DashboardLayout user={user}>
      <div className="space-y-6">
        {/* Banner de Bienvenida y Resumen */}
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Espacio de Trabajo {user.role === "MEDICO" ? "Médico" : user.role === "RECEPCIONISTA" ? "de Recepción" : user.role === "PACIENTE" ? "del Paciente" : "de Administración"}
          </h1>
          <p className="text-xs text-muted-foreground">
            {user.role === "MEDICO"
              ? `Especialidad: ${user.servicio || "General"} | Turno activo: ${user.shift || "No especificado"}`
              : user.role === "RECEPCIONISTA"
              ? "Recepción, check-in en sala de espera y regularización de cargos."
              : user.role === "PACIENTE"
              ? "Consulta tus citas programadas, ventana de confirmación y estado de cuenta."
              : "Supervisión global de la clínica, métricas de operación y auditoría de seguridad."}
          </p>
        </div>

        {/* Tarjetas Métricas */}
        <StatCards
          role={user.role}
          totalCitas={totalCitas}
          enSala={enSala}
          confirmadas={confirmadas}
          realizadas={realizadas}
          totalPenalizacionesMonto={totalPenalizacionesMonto}
        />

        {/* Tabla Operativa de Citas */}
        <div id="agenda">
          <AgendaTable citas={citas} currentUser={user} />
        </div>

        {/* Padrón y Admisión de Pacientes */}
        {user.role !== "PACIENTE" && (
          <div id="pacientes">
            <PacientesTable
              initialPacientes={initialPacientes}
              currentUserRole={user.role}
            />
          </div>
        )}

        {/* Panel de Penalizaciones */}
        <div id="penalizaciones">
          <PenalizacionesPanel
            penalizaciones={penalizaciones}
            currentUserRole={user.role}
          />
        </div>

        {/* Feed de Auditoría para Administradores */}
        {user.role === "ADMIN" && (
          <div id="auditoria">
            <AuditFeed logs={auditLogs} />
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
