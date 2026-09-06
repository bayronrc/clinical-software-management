import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { logAudit } from "@/lib/audit";
import { getCurrentUser, hasPermission } from "./session";
import { UserContext } from "./abac-rules";
import { PermissionKey } from "./permissions";

export type ActionResult<T> =
  | { success: true; data: T; error?: never }
  | { success: false; error: string; data?: never };

export interface ProtectedActionOptions<TInput, TOutput> {
  actionName: string;
  resource: string;
  schema: z.ZodType<TInput>;
  permission?: PermissionKey;
  getResourceId?: (input: TInput) => string | undefined;
  abacCheck?: (user: UserContext, input: TInput) => Promise<boolean> | boolean;
  handler: (
    input: TInput,
    context: { user: UserContext; prisma: typeof prisma }
  ) => Promise<TOutput>;
}

/**
 * Wrapper de alto nivel para Server Actions que ejecuta validación de Zod,
 * verificación de sesión, chequeo RBAC, evaluación ABAC y registro en AuditLog.
 */
export function createProtectedAction<TInput, TOutput>(
  options: ProtectedActionOptions<TInput, TOutput>
) {
  return async (rawInput: unknown): Promise<ActionResult<TOutput>> => {
    // 1. Validación de esquema de entrada con Zod
    const parsed = options.schema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        success: false,
        error: `Validación fallida: ${parsed.error.issues.map((i) => i.message).join(", ")}`,
      };
    }

    const input = parsed.data;
    const resourceId = options.getResourceId ? options.getResourceId(input) : undefined;

    // 2. Comprobación de autenticación
    const user = await getCurrentUser();
    if (!user) {
      return {
        success: false,
        error: "No autenticado. Por favor inicia sesión.",
      };
    }

    // 3. Comprobación RBAC (Role-Based Access Control)
    if (options.permission && !hasPermission(user, options.permission)) {
      await logAudit({
        userId: user.id,
        action: options.actionName,
        resource: options.resource,
        resourceId,
        success: false,
        reason: `Violación RBAC: falta el permiso [${options.permission}]`,
      });

      return {
        success: false,
        error: `Acceso denegado: no posees el permiso [${options.permission}].`,
      };
    }

    // 4. Comprobación ABAC (Attribute-Based Access Control)
    if (options.abacCheck) {
      const allowed = await options.abacCheck(user, input);
      if (!allowed) {
        await logAudit({
          userId: user.id,
          action: options.actionName,
          resource: options.resource,
          resourceId,
          success: false,
          reason: "Violación ABAC: atributos o condiciones de contexto no satisfechas",
        });

        return {
          success: false,
          error: "Acceso denegado: no cumples los requisitos de servicio, asignación o turno para este recurso.",
        };
      }
    }

    // 5. Ejecución del Handler de negocio
    try {
      const result = await options.handler(input, { user, prisma });

      // Registro exitoso en auditoría
      await logAudit({
        userId: user.id,
        action: options.actionName,
        resource: options.resource,
        resourceId,
        success: true,
      });

      return {
        success: true,
        data: result,
      };
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : "Error interno en el servidor";

      await logAudit({
        userId: user.id,
        action: options.actionName,
        resource: options.resource,
        resourceId,
        success: false,
        reason: `Excepción en ejecución: ${errorMessage}`,
      });

      return {
        success: false,
        error: errorMessage,
      };
    }
  };
}
