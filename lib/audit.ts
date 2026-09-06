import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";

export interface LogAuditParams {
  userId: string;
  action: string;
  resource: string;
  resourceId?: string;
  success: boolean;
  reason?: string;
}

export async function logAudit(params: LogAuditParams): Promise<void> {
  try {
    let ip = "127.0.0.1";
    let userAgent = "unknown";

    try {
      const headersList = await headers();
      const forwardedFor = headersList.get("x-forwarded-for");
      if (forwardedFor) ip = forwardedFor.split(",")[0].trim();
      userAgent = headersList.get("user-agent") || "unknown";
    } catch {
      // Fuera de contexto HTTP (scripts, tests, jobs en segundo plano)
    }

    await prisma.auditLog.create({
      data: {
        userId: params.userId,
        action: params.action,
        resource: params.resource,
        resourceId: params.resourceId || "N/A",
        ip,
        userAgent,
        success: params.success,
        reason: params.reason,
      },
    });
  } catch (error) {
    // Evitar que un fallo de auditoría rompa el flujo principal
    console.error("[AuditLog Error]:", error);
  }
}
