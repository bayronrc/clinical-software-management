"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { cobrarPenalizacionAction, exonerarPenalizacionAction } from "@/app/actions/penalizaciones";
import { AlertTriangle, CheckCircle, ShieldCheck, DollarSign } from "lucide-react";

interface PenalizacionItem {
  id: string;
  monto: number;
  motivo: string;
  estado: string;
  justificacionExoneracion?: string | null;
  createdAt: Date;
  paciente: {
    id: string;
    nombre: string;
    apellido: string;
    dni: string;
  };
}

interface PenalizacionesPanelProps {
  penalizaciones: PenalizacionItem[];
  currentUserRole: string;
}

export function PenalizacionesPanel({ penalizaciones, currentUserRole }: PenalizacionesPanelProps) {
  const router = useRouter();
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const handleCobrar = async (penalizacionId: string) => {
    setLoadingId(penalizacionId);
    setFeedback(null);
    const res = await cobrarPenalizacionAction({ penalizacionId });
    if (res.success) {
      setFeedback({ type: "success", text: "Cobro registrado correctamente." });
      router.refresh();
    } else {
      setFeedback({ type: "error", text: res.error });
    }
    setLoadingId(null);
  };

  const handleExonerar = async (penalizacionId: string) => {
    const justificacion = window.prompt(
      "Ingrese la justificación médica/administrativa para exonerar la penalización (mínimo 10 caracteres):"
    );
    if (!justificacion) return;

    setLoadingId(penalizacionId);
    setFeedback(null);
    const res = await exonerarPenalizacionAction({ penalizacionId, justificacion });
    if (res.success) {
      setFeedback({ type: "success", text: "Penalización exonerada por el Administrador con justificación auditada." });
      router.refresh();
    } else {
      setFeedback({ type: "error", text: res.error });
    }
    setLoadingId(null);
  };

  const isReception = currentUserRole === "RECEPCIONISTA" || currentUserRole === "ADMIN";
  const isAdmin = currentUserRole === "ADMIN";

  return (
    <Card className="border-border/60 shadow-xs">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-base font-semibold">Cargos de Penalización y No-Shows</CardTitle>
            <CardDescription className="text-xs">
              Cobro en recepción y exoneración auditada exclusiva para Administradores.
            </CardDescription>
          </div>
          <Badge variant="outline" className="text-xs">
            {penalizaciones.filter((p) => p.estado === "PENDIENTE").length} Pendientes
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        {feedback && (
          <div
            className={`mb-4 rounded-lg p-3 text-xs ${
              feedback.type === "success"
                ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
                : "bg-rose-50 text-rose-800 dark:bg-rose-950/40 dark:text-rose-300"
            }`}
          >
            {feedback.text}
          </div>
        )}

        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Fecha</TableHead>
                <TableHead>Paciente</TableHead>
                <TableHead>Concepto / Motivo</TableHead>
                <TableHead>Monto</TableHead>
                <TableHead>Estado</TableHead>
                {isReception && <TableHead className="text-right">Gestión</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {penalizaciones.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-6 text-center text-muted-foreground text-xs">
                    No se registran penalizaciones en el sistema.
                  </TableCell>
                </TableRow>
              ) : (
                penalizaciones.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="font-mono text-xs">
                      {new Date(p.createdAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell className="text-xs font-medium">
                      {p.paciente.nombre} {p.paciente.apellido}
                      <span className="ml-1 text-muted-foreground font-mono">({p.paciente.dni})</span>
                    </TableCell>
                    <TableCell className="text-xs">
                      <span className="font-medium">
                        {p.motivo === "NO_ASISTIO" ? "Inasistencia (No-Show)" : "Cancelación Tardía"}
                      </span>
                      {p.justificacionExoneracion && (
                        <p className="text-[11px] text-muted-foreground italic">
                          Motivo: {p.justificacionExoneracion}
                        </p>
                      )}
                    </TableCell>
                    <TableCell className="font-mono text-xs font-bold text-foreground">
                      ${p.monto.toFixed(2)}
                    </TableCell>
                    <TableCell>
                      {p.estado === "PENDIENTE" && <Badge variant="destructive">Pendiente</Badge>}
                      {p.estado === "PAGADO" && <Badge variant="success">Pagado</Badge>}
                      {p.estado === "EXONERADO" && <Badge variant="secondary">Exonerado</Badge>}
                    </TableCell>
                    {isReception && (
                      <TableCell className="text-right">
                        {p.estado === "PENDIENTE" ? (
                          <div className="flex items-center justify-end gap-1.5">
                            <Button
                              size="xs"
                              variant="outline"
                              disabled={loadingId === p.id}
                              onClick={() => handleCobrar(p.id)}
                              className="text-xs text-emerald-700 hover:bg-emerald-50 dark:text-emerald-400"
                            >
                              <DollarSign className="size-3" />
                              <span>Cobrar</span>
                            </Button>

                            {isAdmin && (
                              <Button
                                size="xs"
                                variant="ghost"
                                disabled={loadingId === p.id}
                                onClick={() => handleExonerar(p.id)}
                                className="text-xs text-blue-700 hover:bg-blue-50 dark:text-blue-400"
                              >
                                <ShieldCheck className="size-3" />
                                <span>Exonerar</span>
                              </Button>
                            )}
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground italic">Resuelto</span>
                        )}
                      </TableCell>
                    )}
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
