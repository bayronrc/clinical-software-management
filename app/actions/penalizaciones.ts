"use server";

import { z } from "zod";
import { createProtectedAction } from "@/lib/auth/action-client";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { AbacRules } from "@/lib/auth/abac-rules";

/**
 * Server Action para registrar el cobro de una penalización.
 * Permitido para RECEPCIONISTA y ADMIN.
 */
export const cobrarPenalizacionAction = createProtectedAction({
  actionName: "COBRAR_PENALIZACION",
  resource: "Penalizacion",
  permission: PERMISSIONS.PENALIZACIONES_COBRAR,
  schema: z.object({
    penalizacionId: z.string().min(1, "ID de penalización requerido"),
    metodoPago: z.string().default("EFECTIVO"),
  }),
  getResourceId: (input) => input.penalizacionId,
  abacCheck: (user) => {
    return AbacRules.canCobrarPenalizacion(user);
  },
  handler: async (input, { user, prisma }) => {
    const penalizacion = await prisma.penalizacion.findUnique({
      where: { id: input.penalizacionId },
    });

    if (!penalizacion) {
      throw new Error("Penalización no encontrada.");
    }

    if (penalizacion.estado !== "PENDIENTE") {
      throw new Error(`La penalización ya se encuentra ${penalizacion.estado}.`);
    }

    const actualizada = await prisma.penalizacion.update({
      where: { id: input.penalizacionId },
      data: {
        estado: "PAGADO",
        fechaResolucion: new Date(),
        resueltoPorId: user.id,
      },
    });

    return {
      penalizacionId: actualizada.id,
      estado: actualizada.estado,
      monto: Number(actualizada.monto),
    };
  },
});

/**
 * Server Action para exonerar o perdonar una penalización.
 * EXCLUSIVO para ADMIN (requiere justificación obligatoria).
 */
export const exonerarPenalizacionAction = createProtectedAction({
  actionName: "EXONERAR_PENALIZACION",
  resource: "Penalizacion",
  permission: PERMISSIONS.PENALIZACIONES_EXONERAR,
  schema: z.object({
    penalizacionId: z.string().min(1, "ID de penalización requerido"),
    justificacion: z
      .string()
      .min(10, "La justificación debe tener al menos 10 caracteres explicativos"),
  }),
  getResourceId: (input) => input.penalizacionId,
  abacCheck: (user) => {
    return AbacRules.canExonerarPenalizacion(user);
  },
  handler: async (input, { user, prisma }) => {
    const penalizacion = await prisma.penalizacion.findUnique({
      where: { id: input.penalizacionId },
    });

    if (!penalizacion) {
      throw new Error("Penalización no encontrada.");
    }

    if (penalizacion.estado !== "PENDIENTE") {
      throw new Error(`La penalización ya se encuentra ${penalizacion.estado}.`);
    }

    const actualizada = await prisma.penalizacion.update({
      where: { id: input.penalizacionId },
      data: {
        estado: "EXONERADO",
        justificacionExoneracion: input.justificacion,
        fechaResolucion: new Date(),
        resueltoPorId: user.id,
      },
    });

    return {
      penalizacionId: actualizada.id,
      estado: actualizada.estado,
      justificacion: actualizada.justificacionExoneracion,
    };
  },
});

/**
 * Server Action para consultar las penalizaciones de un paciente.
 */
export const obtenerPenalizacionesPacienteAction = createProtectedAction({
  actionName: "OBTENER_PENALIZACIONES_PACIENTE",
  resource: "Penalizacion",
  permission: PERMISSIONS.PENALIZACIONES_READ,
  schema: z.object({
    pacienteId: z.string().min(1, "ID del paciente requerido"),
  }),
  abacCheck: (user, input) => {
    if (AbacRules.isAdmin(user) || user.permissions.includes(PERMISSIONS.PENALIZACIONES_COBRAR)) {
      return true;
    }
    // Paciente solo puede ver sus propias penalizaciones
    return user.pacienteId === input.pacienteId;
  },
  handler: async (input, { prisma }) => {
    const penalizaciones = await prisma.penalizacion.findMany({
      where: { pacienteId: input.pacienteId },
      orderBy: { createdAt: "desc" },
      include: {
        cita: {
          select: {
            fecha: true,
            servicio: true,
            motivo: true,
          },
        },
      },
    });

    return penalizaciones.map((p) => ({
      id: p.id,
      monto: Number(p.monto),
      motivo: p.motivo,
      estado: p.estado,
      justificacion: p.justificacionExoneracion,
      createdAt: p.createdAt,
      cita: p.cita,
    }));
  },
});
