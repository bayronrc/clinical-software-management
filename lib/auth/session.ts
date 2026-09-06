import { auth } from "@/auth";
import { UserContext } from "./abac-rules";
import { PermissionKey, ROLES } from "./permissions";

/**
 * Obtiene el usuario autenticado actual con sus permisos y atributos clínicos.
 */
export async function getCurrentUser(): Promise<UserContext | null> {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return null;
    }

    return {
      id: session.user.id,
      email: session.user.email || "",
      nombre: session.user.nombre || "",
      apellido: session.user.apellido || "",
      role: session.user.role || "",
      permissions: session.user.permissions || [],
      servicio: session.user.servicio || null,
      shift: session.user.shift || null,
      pacienteId: session.user.pacienteId || null,
    };
  } catch {
    // Si se invoca fuera de un contexto de solicitud Next.js (ej. tests o scripts)
    return null;
  }
}

/**
 * Exige que exista un usuario autenticado o lanza un error.
 */
export async function requireAuth(): Promise<UserContext> {
  const user = await getCurrentUser();
  if (!user) {
    throw new Error("UNAUTHORIZED: Debes iniciar sesión para realizar esta acción.");
  }
  return user;
}

/**
 * Verifica si el usuario posee un permiso RBAC específico (ADMIN tiene bypass).
 */
export function hasPermission(user: UserContext, permission: PermissionKey): boolean {
  if (user.role === ROLES.ADMIN) return true;
  return user.permissions.includes(permission);
}

/**
 * Exige un permiso RBAC específico o lanza un error de acceso prohibido.
 */
export async function requirePermission(permission: PermissionKey): Promise<UserContext> {
  const user = await requireAuth();
  if (!hasPermission(user, permission)) {
    throw new Error(`FORBIDDEN: No tienes el permiso requerido [${permission}].`);
  }
  return user;
}
