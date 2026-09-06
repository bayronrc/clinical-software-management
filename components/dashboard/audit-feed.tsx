import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ShieldCheck, Terminal } from "lucide-react";

interface AuditItem {
  id: string;
  action: string;
  resource: string;
  resourceId: string;
  ip: string;
  success: boolean;
  reason?: string | null;
  createdAt: Date;
  user: {
    email: string;
    nombre: string;
    apellido: string;
  };
}

interface AuditFeedProps {
  logs: AuditItem[];
}

export function AuditFeed({ logs }: AuditFeedProps) {
  return (
    <Card className="border-border/60 shadow-xs" id="auditoria">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <ShieldCheck className="size-4 text-blue-600" />
              <span>Registro de Seguridad y Auditoría en Vivo (AuditLog)</span>
            </CardTitle>
            <CardDescription className="text-xs">
              Trazabilidad inmutable de todas las ejecuciones autorizadas y bloqueos por RBAC/ABAC.
            </CardDescription>
          </div>
          <Badge variant="outline" className="text-[11px] font-mono">
            {logs.length} Eventos Recientes
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Hora</TableHead>
                <TableHead>Acción</TableHead>
                <TableHead>Recurso</TableHead>
                <TableHead>Usuario</TableHead>
                <TableHead>IP</TableHead>
                <TableHead>Resultado</TableHead>
                <TableHead>Detalle / Motivo</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {logs.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="py-6 text-center text-muted-foreground text-xs">
                    Sin eventos registrados aún.
                  </TableCell>
                </TableRow>
              ) : (
                logs.map((log) => (
                  <TableRow key={log.id}>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {new Date(log.createdAt).toLocaleTimeString()}
                    </TableCell>
                    <TableCell className="font-mono text-xs font-semibold">
                      {log.action}
                    </TableCell>
                    <TableCell className="text-xs">{log.resource}</TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {log.user.email}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {log.ip}
                    </TableCell>
                    <TableCell>
                      {log.success ? (
                        <Badge variant="success" className="text-[10px]">
                          Autorizado
                        </Badge>
                      ) : (
                        <Badge variant="destructive" className="text-[10px]">
                          Bloqueado
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground max-w-[200px] truncate">
                      {log.reason || "Operación procesada con éxito"}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
