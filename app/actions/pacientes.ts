"use server";

import { z } from "zod";
import { createProtectedAction } from "@/lib/auth/action-client";
import { PERMISSIONS } from "@/lib/auth/permissions";
import {
  TipoDocumentoEnum,
  RegimenSaludEnum,
  EstadoAfiliacionEnum,
  validarFormatoDocumento,
} from "@/lib/validators/documentos";

/**
 * Esquema de entrada para Admisión de nuevo paciente
 */
const admitirPacienteSchema = z
  .object({
    tipoDocumento: TipoDocumentoEnum,
    dni: z.string().min(1, "El número de documento es obligatorio"),
    nombre: z.string().min(2, "El nombre debe tener al menos 2 caracteres"),
    apellido: z.string().min(2, "El apellido debe tener al menos 2 caracteres"),
    fechaNacimiento: z.string().refine((val) => !isNaN(Date.parse(val)), {
      message: "Fecha de nacimiento inválida",
    }),
    genero: z.enum(["MASCULINO", "FEMENINO", "OTRO"]),
    telefono: z.string().optional(),
    direccion: z.string().optional(),
    grupoSanguineo: z.string().optional(),
    alergias: z.string().optional(),
    contactoEmergenciaNombre: z.string().optional(),
    contactoEmergenciaTelefono: z.string().optional(),
    epsId: z.string().optional().nullable(),
    numeroAfiliacion: z.string().optional().nullable(),
    regimen: RegimenSaludEnum.default("PARTICULAR"),
    estadoAfiliacion: EstadoAfiliacionEnum.default("ACTIVO"),
  })
  .superRefine((data, ctx) => {
    const validacion = validarFormatoDocumento(data.tipoDocumento, data.dni);
    if (!validacion.valido) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: validacion.mensaje || "Documento inválido para el tipo seleccionado",
        path: ["dni"],
      });
    }

    if (data.regimen !== "PARTICULAR" && !data.epsId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Debe seleccionar una EPS para el régimen especificado",
        path: ["epsId"],
      });
    }
  });

/**
 * Server Action: Admitir nuevo paciente en recepción o administración
 */
export const admitirPacienteAction = createProtectedAction({
  actionName: "ADMITIR_PACIENTE",
  resource: "Paciente",
  permission: PERMISSIONS.PACIENTES_CREATE,
  schema: admitirPacienteSchema,
  getResourceId: (input) => `${input.tipoDocumento}:${input.dni}`,
  handler: async (input, { prisma, user }) => {
    // 1. Validar que no exista un paciente con el mismo tipo y número de documento
    const existente = await prisma.paciente.findUnique({
      where: {
        tipoDocumento_dni_unique: {
          tipoDocumento: input.tipoDocumento,
          dni: input.dni.trim().toUpperCase(),
        },
      },
    });

    if (existente) {
      throw new Error(
        `Ya existe un paciente registrado con ${input.tipoDocumento} N° ${input.dni}. Expediente: ${existente.nombre} ${existente.apellido}`
      );
    }

    // 2. Si se proporciona EPS, verificar que exista y esté activa
    if (input.epsId) {
      const eps = await prisma.eps.findUnique({
        where: { id: input.epsId },
      });
      if (!eps || !eps.activo) {
        throw new Error("La EPS seleccionada no existe o no se encuentra activa en el catálogo.");
      }
    }

    // 3. Crear el registro del paciente
    const nuevoPaciente = await prisma.paciente.create({
      data: {
        tipoDocumento: input.tipoDocumento,
        dni: input.dni.trim().toUpperCase(),
        nombre: input.nombre.trim(),
        apellido: input.apellido.trim(),
        fechaNacimiento: new Date(input.fechaNacimiento),
        genero: input.genero,
        telefono: input.telefono?.trim() || null,
        direccion: input.direccion?.trim() || null,
        grupoSanguineo: input.grupoSanguineo?.trim() || null,
        alergias: input.alergias?.trim() || null,
        contactoEmergenciaNombre: input.contactoEmergenciaNombre?.trim() || null,
        contactoEmergenciaTelefono: input.contactoEmergenciaTelefono?.trim() || null,
        epsId: input.epsId || null,
        numeroAfiliacion: input.numeroAfiliacion?.trim() || null,
        regimen: input.regimen,
        estadoAfiliacion: input.estadoAfiliacion,
      },
      include: {
        eps: true,
      },
    });

    return {
      pacienteId: nuevoPaciente.id,
      nombreCompleto: `${nuevoPaciente.nombre} ${nuevoPaciente.apellido}`,
      documento: `${nuevoPaciente.tipoDocumento} ${nuevoPaciente.dni}`,
      eps: nuevoPaciente.eps?.nombre || "PARTICULAR",
      regimen: nuevoPaciente.regimen,
      estadoAfiliacion: nuevoPaciente.estadoAfiliacion,
    };
  },
});

/**
 * Esquema de entrada para actualización de EPS
 */
const actualizarEpsSchema = z.object({
  pacienteId: z.string().min(1, "ID de paciente requerido"),
  epsId: z.string().optional().nullable(),
  numeroAfiliacion: z.string().optional().nullable(),
  regimen: RegimenSaludEnum,
  estadoAfiliacion: EstadoAfiliacionEnum,
  motivoCambio: z.string().optional(),
});

/**
 * Server Action: Actualizar cobertura y EPS de un paciente
 */
export const actualizarEpsPacienteAction = createProtectedAction({
  actionName: "ACTUALIZAR_EPS_PACIENTE",
  resource: "Paciente",
  permission: PERMISSIONS.PACIENTES_UPDATE,
  schema: actualizarEpsSchema,
  getResourceId: (input) => input.pacienteId,
  handler: async (input, { prisma }) => {
    const paciente = await prisma.paciente.findUnique({
      where: { id: input.pacienteId },
    });

    if (!paciente) {
      throw new Error("El paciente no existe en el sistema.");
    }

    if (input.epsId) {
      const eps = await prisma.eps.findUnique({
        where: { id: input.epsId },
      });
      if (!eps || !eps.activo) {
        throw new Error("La EPS especificada no existe o no está habilitada.");
      }
    }

    const actualizado = await prisma.paciente.update({
      where: { id: input.pacienteId },
      data: {
        epsId: input.epsId || null,
        numeroAfiliacion: input.numeroAfiliacion?.trim() || null,
        regimen: input.regimen,
        estadoAfiliacion: input.estadoAfiliacion,
      },
      include: {
        eps: true,
      },
    });

    return {
      pacienteId: actualizado.id,
      eps: actualizado.eps?.nombre || "PARTICULAR",
      regimen: actualizado.regimen,
      estadoAfiliacion: actualizado.estadoAfiliacion,
    };
  },
});

/**
 * Server Action: Búsqueda predictiva de pacientes
 */
export const buscarPacientesAction = createProtectedAction({
  actionName: "BUSCAR_PACIENTES",
  resource: "Paciente",
  permission: PERMISSIONS.PACIENTES_READ,
  schema: z.object({
    query: z.string().min(1, "Término de búsqueda requerido"),
  }),
  handler: async (input, { prisma }) => {
    const q = input.query.trim();

    const pacientes = await prisma.paciente.findMany({
      where: {
        OR: [
          { dni: { contains: q, mode: "insensitive" } },
          { nombre: { contains: q, mode: "insensitive" } },
          { apellido: { contains: q, mode: "insensitive" } },
        ],
      },
      take: 15,
      orderBy: { apellido: "asc" },
      include: {
        eps: { select: { id: true, nombre: true, codigo: true } },
      },
    });

    return pacientes.map((p) => ({
      id: p.id,
      tipoDocumento: p.tipoDocumento,
      dni: p.dni,
      nombre: p.nombre,
      apellido: p.apellido,
      nombreCompleto: `${p.nombre} ${p.apellido}`,
      telefono: p.telefono,
      eps: p.eps?.nombre || "PARTICULAR",
      regimen: p.regimen,
      estadoAfiliacion: p.estadoAfiliacion,
      numeroAfiliacion: p.numeroAfiliacion,
    }));
  },
});

/**
 * Server Action: Obtener catálogo de EPS activas
 */
export const getEpsCatalogoAction = createProtectedAction({
  actionName: "GET_EPS_CATALOGO",
  resource: "Eps",
  permission: PERMISSIONS.PACIENTES_READ,
  schema: z.object({}),
  handler: async (_, { prisma }) => {
    return await prisma.eps.findMany({
      where: { activo: true },
      orderBy: { nombre: "asc" },
      select: { id: true, codigo: true, nombre: true },
    });
  },
});
