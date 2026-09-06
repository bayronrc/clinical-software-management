export const PERMISSIONS = {
  // Citas médicas
  CITAS_READ: "citas:read",
  CITAS_CREATE: "citas:create",
  CITAS_UPDATE: "citas:update",
  CITAS_CONFIRMAR: "citas:confirmar",
  CITAS_CHECKIN: "citas:checkin",
  CITAS_CANCEL: "citas:cancel",
  CITAS_DELETE: "citas:delete",

  // Historias Clínicas
  HISTORIAS_READ: "historias:read",
  HISTORIAS_CREATE: "historias:create",
  HISTORIAS_UPDATE: "historias:update",

  // Gestión de Pacientes
  PACIENTES_READ: "pacientes:read",
  PACIENTES_CREATE: "pacientes:create",
  PACIENTES_UPDATE: "pacientes:update",
  PACIENTES_DELETE: "pacientes:delete",

  // Penalizaciones y multas
  PENALIZACIONES_READ: "penalizaciones:read",
  PENALIZACIONES_COBRAR: "penalizaciones:cobrar",
  PENALIZACIONES_EXONERAR: "penalizaciones:exonerar",

  // Usuarios y Roles
  USERS_READ: "users:read",
  USERS_MANAGE: "users:manage",
  ROLES_MANAGE: "roles:manage",

  // Auditoría
  AUDIT_READ: "audit:read",
} as const;

export type PermissionKey = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export const ROLES = {
  ADMIN: "ADMIN",
  MEDICO: "MEDICO",
  ENFERMERO: "ENFERMERO",
  RECEPCIONISTA: "RECEPCIONISTA",
  PACIENTE: "PACIENTE",
} as const;

export type RoleKey = (typeof ROLES)[keyof typeof ROLES];
