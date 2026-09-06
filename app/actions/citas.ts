"use server";

import { z } from "zod";
import { createProtectedAction } from "@/lib/auth/action-client";
import { PERMISSIONS, ROLES } from "@/lib/auth/permissions";
import { AbacRules } from "@/lib/auth/abac-rules";

/**
 * Server Action para crear una cita médica.
 * Valida:
 * 1. RBAC: Permiso `citas:create`
 * 2. Slot de 15 minutos: Minutos deben ser 00, 15, 30 o 45
 * 3. Deuda: Paciente NO debe tener penalizaciones PENDIENTES
 * 4. Anticolisión: Verificación de citas activas en el mismo slot para el médico
 */
export const crearCitaAction = createProtectedAction({
  actionName: "CREAR_CITA",
  resource: "Cita",
  permission: PERMISSIONS.CITAS_CREATE,
  schema: z.object({
    pacienteId: z.string().min(1, "ID del paciente requerido"),
    medicoId: z.string().min(1, "ID del médico requerido"),
    servicio: z.string().min(1, "Servicio requerido"),
    fecha: z.string().datetime("Formato de fecha inválido"),
    motivo: z.string().min(3, "El motivo debe tener al menos 3 caracteres"),
  }),
  abacCheck: async (user, input) => {
    if (AbacRules.isAdmin(user)) return true;

    // Si es personal con servicio asignado, debe coincidir con el de la cita
    if (user.servicio && !AbacRules.canAccessServicio(user, input.servicio)) {
      return false;
    }

    return true;
  },
  handler: async (input, { prisma }) => {
    const fechaObj = new Date(input.fecha);

    // 1. Validar alineación exacta a slot de 15 minutos
    if (!AbacRules.isValid15MinSlot(fechaObj)) {
      throw new Error(
        "El horario de la cita debe estar alineado a bloques de 15 minutos exactos (ej. 08:00, 08:15, 08:30, 08:45)."
      );
    }

    // 2. Verificar si el paciente tiene penalizaciones pendientes
    const penalizacionPendiente = await prisma.penalizacion.findFirst({
      where: {
        pacienteId: input.pacienteId,
        estado: "PENDIENTE",
      },
    });

    if (penalizacionPendiente) {
      throw new Error(
        `El paciente tiene una penalización pendiente de $${penalizacionPendiente.monto}. Debe regularizarla en recepción antes de agendar.`
      );
    }

    // 3. Verificar disponibilidad del médico (Anticolisión)
    const citaExistente = await prisma.cita.findFirst({
      where: {
        medicoId: input.medicoId,
        fecha: fechaObj,
        estado: { not: "CANCELADA" },
      },
    });

    if (citaExistente) {
      throw new Error(
        "El médico ya tiene una cita activa asignada en este bloque horario. Por favor selecciona otro slot."
      );
    }

    const nuevaCita = await prisma.cita.create({
      data: {
        pacienteId: input.pacienteId,
        medicoId: input.medicoId,
        servicio: input.servicio,
        fecha: fechaObj,
        motivo: input.motivo,
        estado: "PENDIENTE",
      },
    });

    return {
      citaId: nuevaCita.id,
      estado: nuevaCita.estado,
      fecha: nuevaCita.fecha,
    };
  },
});

/**
 * Server Action para confirmar una cita (Ventana de 48h a 24h antes).
 */
export const confirmarCitaAction = createProtectedAction({
  actionName: "CONFIRMAR_CITA",
  resource: "Cita",
  permission: PERMISSIONS.CITAS_CONFIRMAR,
  schema: z.object({
    citaId: z.string().min(1, "ID de cita requerido"),
  }),
  getResourceId: (input) => input.citaId,
  abacCheck: async (user, input) => {
    if (AbacRules.isAdmin(user) || user.role === ROLES.RECEPCIONISTA) return true;

    const { prisma } = await import("@/lib/prisma");
    const cita = await prisma.cita.findUnique({
      where: { id: input.citaId },
      select: { pacienteId: true },
    });

    if (!cita) return false;
    return AbacRules.canAccessPatientCita(user, { pacienteId: cita.pacienteId });
  },
  handler: async (input, { user, prisma }) => {
    const cita = await prisma.cita.findUnique({
      where: { id: input.citaId },
    });

    if (!cita) {
      throw new Error("Cita no encontrada.");
    }

    if (cita.estado !== "PENDIENTE") {
      throw new Error(`La cita ya se encuentra en estado ${cita.estado}.`);
    }

    // Validar ventana de confirmación
    if (!AbacRules.canConfirmCita(user, cita.fecha)) {
      throw new Error(
        "La confirmación de cita debe realizarse dentro de la ventana de 48h a 24h previas a la atención."
      );
    }

    const actualizada = await prisma.cita.update({
      where: { id: input.citaId },
      data: { estado: "CONFIRMADA" },
    });

    return {
      citaId: actualizada.id,
      estado: actualizada.estado,
    };
  },
});

/**
 * Server Action para check-in de paciente en recepción (cambio a EN_SALA_DE_ESPERA).
 */
export const checkInCitaAction = createProtectedAction({
  actionName: "CHECKIN_CITA",
  resource: "Cita",
  permission: PERMISSIONS.CITAS_CHECKIN,
  schema: z.object({
    citaId: z.string().min(1, "ID de cita requerido"),
  }),
  getResourceId: (input) => input.citaId,
  handler: async (input, { prisma }) => {
    const cita = await prisma.cita.findUnique({
      where: { id: input.citaId },
      include: { paciente: true },
    });

    if (!cita) {
      throw new Error("Cita no encontrada.");
    }

    if (cita.estado !== "CONFIRMADA") {
      throw new Error("Solo citas en estado CONFIRMADA pueden registrar ingreso a sala de espera.");
    }

    // Verificar si el paciente tiene penalizaciones pendientes en el momento de llegada
    const deuda = await prisma.penalizacion.findFirst({
      where: {
        pacienteId: cita.pacienteId,
        estado: "PENDIENTE",
      },
    });

    if (deuda) {
      throw new Error(
        `El paciente tiene un cargo pendiente de $${deuda.monto}. Debe cobrarse antes de permitir el ingreso a consulta.`
      );
    }

    const actualizada = await prisma.cita.update({
      where: { id: input.citaId },
      data: { estado: "EN_SALA_DE_ESPERA" },
    });

    return {
      citaId: actualizada.id,
      estado: actualizada.estado,
    };
  },
});

/**
 * Server Action para cancelar una cita.
 * Si la cancelación es el mismo día calendario o dentro de 24h, genera penalización con el monto del servicio.
 */
export const cancelarCitaAction = createProtectedAction({
  actionName: "CANCELAR_CITA",
  resource: "Cita",
  permission: PERMISSIONS.CITAS_CANCEL,
  schema: z.object({
    citaId: z.string().min(1, "El ID de la cita es requerido"),
    motivo: z.string().optional(),
  }),
  getResourceId: (input) => input.citaId,
  abacCheck: async (user, input) => {
    if (AbacRules.isAdmin(user)) return true;

    const { prisma } = await import("@/lib/prisma");
    const cita = await prisma.cita.findUnique({
      where: { id: input.citaId },
      select: {
        medicoId: true,
        pacienteId: true,
        servicio: true,
      },
    });

    if (!cita) return false;

    const esMedicoAsignado = AbacRules.canModifyCita(user, {
      medicoId: cita.medicoId,
      servicio: cita.servicio,
    });

    const esPacientePropio = AbacRules.canAccessPatientCita(user, {
      pacienteId: cita.pacienteId,
    });

    return esMedicoAsignado || esPacientePropio || user.role === ROLES.RECEPCIONISTA;
  },
  handler: async (input, { prisma }) => {
    const cita = await prisma.cita.findUnique({
      where: { id: input.citaId },
    });

    if (!cita) {
      throw new Error("Cita no encontrada.");
    }

    if (cita.estado === "CANCELADA" || cita.estado === "REALIZADA") {
      throw new Error(`No se puede cancelar una cita en estado ${cita.estado}.`);
    }

    const now = new Date();
    const esCancelacionTardia = AbacRules.isSameDayCancellation(cita.fecha, now);

    let penalizacionGenerada: { id: string; monto: number } | null = null;

    // Transacción atómica: Cancelar cita y, si aplica, generar penalización
    await prisma.$transaction(async (tx) => {
      await tx.cita.update({
        where: { id: input.citaId },
        data: {
          estado: "CANCELADA",
        },
      });

      if (esCancelacionTardia) {
        // Obtener monto de penalización del servicio
        const config = await tx.servicioConfig.findUnique({
          where: { nombre: cita.servicio },
        });

        const monto = config?.montoPenalizacion ? Number(config.montoPenalizacion) : 5.0;

        const penalizacion = await tx.penalizacion.create({
          data: {
            pacienteId: cita.pacienteId,
            citaId: cita.id,
            monto,
            motivo: "CANCELACION_TARDIA",
            estado: "PENDIENTE",
          },
        });

        penalizacionGenerada = { id: penalizacion.id, monto };
      }
    });

    return {
      citaId: cita.id,
      estado: "CANCELADA" as const,
      penalizacionAplicada: Boolean(penalizacionGenerada),
      penalizacion: penalizacionGenerada,
    };
  },
});
