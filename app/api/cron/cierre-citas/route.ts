import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { logAudit } from "@/lib/audit";

/**
 * Endpoint de Cron nocturno para cierre diario de citas:
 * 1. Pasa citas CONFIRMADAS expiradas a NO_ASISTIO y genera Penalización según el servicio.
 * 2. Pasa citas PENDIENTES que no fueron confirmadas con al menos 24h a CANCELADA sin multa.
 * Protegido mediante Authorization: Bearer <CRON_SECRET>.
 */
export async function GET(req: NextRequest) {
  return handleCronExecution(req);
}

export async function POST(req: NextRequest) {
  return handleCronExecution(req);
}

async function handleCronExecution(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  const cronSecret = process.env.CRON_SECRET;

  if (!cronSecret) {
    return NextResponse.json(
      { error: "CRON_SECRET is not configured" },
      { status: 500 }
    );
  }

  if (authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();
  const limiteConfirmacion24h = new Date(now.getTime() + 24 * 60 * 60 * 1000);

  try {
    let procesadasNoShow = 0;
    let autoCanceladasPendientes = 0;

    // 1. Obtener catálogo de tarifas de servicios
    const serviciosConfig = await prisma.servicioConfig.findMany();
    const mapaTarifas = new Map(
      serviciosConfig.map((s) => [s.nombre.toLowerCase(), Number(s.montoPenalizacion)])
    );

    // 2. Buscar citas CONFIRMADAS cuya hora ya pasó y no se hizo check-in
    const citasNoShow = await prisma.cita.findMany({
      where: {
        fecha: { lt: now },
        estado: "CONFIRMADA",
      },
    });

    for (const cita of citasNoShow) {
      const tarifa = mapaTarifas.get(cita.servicio.toLowerCase()) ?? 5.0;

      await prisma.$transaction(async (tx) => {
        await tx.cita.update({
          where: { id: cita.id },
          data: { estado: "NO_ASISTIO" },
        });

        // Crear penalización solo si no existe ya una asociada a esa cita
        const penalizacionPrevia = await tx.penalizacion.findUnique({
          where: { citaId: cita.id },
        });

        if (!penalizacionPrevia) {
          await tx.penalizacion.create({
            data: {
              pacienteId: cita.pacienteId,
              citaId: cita.id,
              monto: tarifa,
              motivo: "NO_ASISTIO",
              estado: "PENDIENTE",
            },
          });
        }
      });
      procesadasNoShow++;
    }

    // 3. Buscar citas PENDIENTES con menos de 24h restantes que nunca fueron confirmadas
    const citasPendientesExpiradas = await prisma.cita.findMany({
      where: {
        fecha: { lte: limiteConfirmacion24h },
        estado: "PENDIENTE",
      },
    });

    for (const cita of citasPendientesExpiradas) {
      await prisma.cita.update({
        where: { id: cita.id },
        data: { estado: "CANCELADA" },
      });
      autoCanceladasPendientes++;
    }

    // 4. Registrar evento en AuditLog
    // Obtener un usuario de sistema o admin para asociar la auditoría
    const systemUser = await prisma.user.findFirst({
      where: { role: { name: "ADMIN" } },
    });

    if (systemUser) {
      await logAudit({
        userId: systemUser.id,
        action: "CRON_CIERRE_DIARIO_CITAS",
        resource: "Citas",
        success: true,
        reason: `Cierre ejecutado: ${procesadasNoShow} no-shows multados, ${autoCanceladasPendientes} citas pendientes auto-canceladas`,
      });
    }

    return NextResponse.json({
      success: true,
      timestamp: now.toISOString(),
      procesadasNoShow,
      autoCanceladasPendientes,
    });
  } catch (error: unknown) {
    const errorMsg = error instanceof Error ? error.message : "Error desconocido en el cron";
    console.error("[Cron Cierre Citas Error]:", error);

    return NextResponse.json(
      { success: false, error: errorMsg },
      { status: 500 }
    );
  }
}
