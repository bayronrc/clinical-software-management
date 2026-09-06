import { z } from "zod";

export const TipoDocumentoEnum = z.enum(["DNI", "CE", "PASAPORTE", "TI", "RC"]);
export type TipoDocumentoType = z.infer<typeof TipoDocumentoEnum>;

export const RegimenSaludEnum = z.enum([
  "CONTRIBUTIVO",
  "SUBSIDIADO",
  "PARTICULAR",
  "PREPAGADA",
]);
export type RegimenSaludType = z.infer<typeof RegimenSaludEnum>;

export const EstadoAfiliacionEnum = z.enum(["ACTIVO", "INACTIVO", "SUSPENDIDO"]);
export type EstadoAfiliacionType = z.infer<typeof EstadoAfiliacionEnum>;

/**
 * Valida el formato y longitud del documento según la reglamentación aplicable:
 * - DNI: Exactamente 8 dígitos numéricos.
 * - CE (Carné de Extranjería): 9 a 12 caracteres alfanuméricos.
 * - PASAPORTE: 6 a 16 caracteres alfanuméricos.
 * - TI (Tarjeta de Identidad): 10 a 11 dígitos numéricos.
 * - RC (Registro Civil): 10 a 11 dígitos numéricos.
 */
export function validarFormatoDocumento(
  tipo: TipoDocumentoType,
  numero: string
): { valido: boolean; mensaje?: string } {
  const docLimpio = numero.trim().toUpperCase();

  if (!docLimpio) {
    return { valido: false, mensaje: "El número de documento es obligatorio." };
  }

  switch (tipo) {
    case "DNI":
      if (!/^\d{8}$/.test(docLimpio)) {
        return {
          valido: false,
          mensaje: "El DNI debe tener exactamente 8 dígitos numéricos.",
        };
      }
      break;

    case "CE":
      if (!/^[A-Z0-9]{9,12}$/.test(docLimpio)) {
        return {
          valido: false,
          mensaje: "El Carné de Extranjería debe tener entre 9 y 12 caracteres alfanuméricos.",
        };
      }
      break;

    case "PASAPORTE":
      if (!/^[A-Z0-9]{6,16}$/.test(docLimpio)) {
        return {
          valido: false,
          mensaje: "El Pasaporte debe tener entre 6 y 16 caracteres alfanuméricos.",
        };
      }
      break;

    case "TI":
      if (!/^\d{10,11}$/.test(docLimpio)) {
        return {
          valido: false,
          mensaje: "La Tarjeta de Identidad debe tener 10 u 11 dígitos numéricos.",
        };
      }
      break;

    case "RC":
      if (!/^\d{10,11}$/.test(docLimpio)) {
        return {
          valido: false,
          mensaje: "El Registro Civil debe tener 10 u 11 dígitos numéricos.",
        };
      }
      break;

    default:
      return { valido: false, mensaje: "Tipo de documento no soportado." };
  }

  return { valido: true };
}

/**
 * Esquema Zod reusable para validación de tipo y número de documento
 */
export const documentoSchema = z
  .object({
    tipoDocumento: TipoDocumentoEnum,
    dni: z.string().min(1, "El número de documento es requerido"),
  })
  .superRefine((data, ctx) => {
    const validacion = validarFormatoDocumento(data.tipoDocumento, data.dni);
    if (!validacion.valido) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: validacion.mensaje || "Documento inválido",
        path: ["dni"],
      });
    }
  });
