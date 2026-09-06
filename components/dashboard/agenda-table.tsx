"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { checkInCitaAction, confirmarCitaAction, cancelarCitaAction } from "@/app/actions/citas";
import { Clock, AlertCircle, Check, X, LogIn, Stethoscope } from "lucide-react";

interface CitaItem {
  id: string;
  fecha: Date;
  motivo: string;
  estado: string;
  servicio: string;
  medicoId: string;
  pacienteId: string;
  medico: { id: string; nombre: string; apellido: string };
  paciente: { id: string; nombre: string; apellido: string };
}

interface AgendaTableProps {
  citas: CitaItem[];
  currentUser: {
    id: string;
    role: string;
    servicio?: string | null;
    pacienteId?: string | null;
  };
}

export function AgendaTable({ citas, currentUser }: AgendaTableProps) {
  const router = useRouter();
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const getEstadoBadge = (estado: string) => {
    switch (estado) {
      case "PENDIENTE":
        return <Badge variant="warning">Pendiente</Badge>;
      case "CONFIRMADA":
        return <Badge variant="info">Confirmada</Badge>;
      case "EN_SALA_DE_ESPERA":
        return <Badge className="bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300">En Sala</Badge>;
      case "EN_ATENCION":
        return <Badge className="bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300">En Consulta</Badge>;
      case "REALIZADA":
        return <Badge variant="success">Realizada</Badge>;
      case "CANCELADA":
        return <Badge variant="destructive">Cancelada</Badge>;
      case "NO_ASISTIO":
        return <Badge className="bg-zinc-200 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-300">No Asistió</Badge>;
      default:
        return <Badge variant="outline">{estado}</Badge>;
    }
  };

  const handleCheckIn = async (citaId: string) => {
    setActionLoading(citaId);
    setFeedback(null);
    const res = await checkInCitaAction({ citaId });
    if (res.success) {
      setFeedback({ type: "success", text: "Check-in completado: Paciente pasó a sala de espera." });
      router.refresh();
    } else {
      setFeedback({ type: "error", text: res.error });
    }
    setActionLoading(null);
  };

  const handleConfirmar = async (citaId: string) => {
    setActionLoading(citaId);
    setFeedback(null);
    const res = await confirmarCitaAction({ citaId });
    if (res.success) {
      setFeedback({ type: "success", text: "Cita confirmada exitosamente." });
      router.refresh();
    } else {
      setFeedback({ type: "error", text: res.error });
    }
    setActionLoading(null);
  };

  const handleCancelar = async (citaId: string) => {
    const confirmCancel = window.confirm(
      "¿Estás seguro de cancelar esta cita? Recuerda que si es el mismo día calendario generará un cargo administrativo de penalización."
    );
    if (!confirmCancel) return;

    setActionLoading(citaId);
    setFeedback(null);
    const res = await cancelarCitaAction({ citaId, motivo: "Cancelación desde Dashboard" });
    if (res.success) {
      const data = res.data as {
        citaId: string;
        estado: string;
        penalizacionAplicada: boolean;
        penalizacion: { id: string; monto: number } | null;
      };
      const msg = data.penalizacionAplicada && data.penalizacion
        ? `Cita cancelada con penalización de $${data.penalizacion.monto.toFixed(2)} por cancelación tardía.`
        : "Cita cancelada con antelación sin penalización.";
      setFeedback({ type: "success", text: msg });
      router.refresh();
    } else {
      setFeedback({ type: "error", text: res.error });
    }
    setActionLoading(null);
  };

  return (
    <Card className="border-border/60 shadow-xs">
      <CardHeader>
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-base font-semibold">Agenda Operativa de Citas</CardTitle>
            <CardDescription className="text-xs">
              Slots de 15 minutos sincronizados con reglas RBAC/ABAC y prevención de colisiones.
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {feedback && (
          <div
            className={`mb-4 flex items-center gap-2 rounded-lg p-3 text-xs ${
              feedback.type === "success"
                ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
                : "bg-rose-50 text-rose-800 dark:bg-rose-950/40 dark:text-rose-300"
            }`}
          >
            <AlertCircle className="size-4 shrink-0" />
            <span>{feedback.text}</span>
          </div>
        )}

        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[140px]">Horario (Slot)</TableHead>
                <TableHead>Paciente</TableHead>
                <TableHead>Médico / Especialidad</TableHead>
                <TableHead>Motivo</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {citas.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-8 text-center text-muted-foreground text-xs">
                    No hay citas programadas actualmente.
                  </TableCell>
                </TableRow>
              ) : (
                citas.map((cita) => {
                  const fechaObj = new Date(cita.fecha);
                  const isOwnerDoctor = currentUser.role === "MEDICO" && cita.medicoId === currentUser.id;
                  const isReception = currentUser.role === "RECEPCIONISTA" || currentUser.role === "ADMIN";
                  const isOwnerPatient = currentUser.role === "PACIENTE" && cita.pacienteId === currentUser.pacienteId;

                  return (
                    <TableRow key={cita.id}>
                      <TableCell className="font-mono text-xs font-medium">
                        <div className="flex items-center gap-1.5">
                          <Clock className="size-3.5 text-muted-foreground" />
                          <span>
                            {fechaObj.toLocaleDateString([], { day: "2-digit", month: "2-digit" })}{" "}
                            {fechaObj.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="font-medium text-xs">
                        {cita.paciente.nombre} {cita.paciente.apellido}
                      </TableCell>
                      <TableCell className="text-xs">
                        <div>
                          <span className="font-medium">{cita.medico.nombre} {cita.medico.apellido}</span>
                          <span className="text-muted-foreground ml-1">({cita.servicio})</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground max-w-[180px] truncate">
                        {cita.motivo}
                      </TableCell>
                      <TableCell>{getEstadoBadge(cita.estado)}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Confirmación de Cita (Paciente o Recepción) */}
                          {cita.estado === "PENDIENTE" && (isReception || isOwnerPatient) && (
                            <Button
                              size="xs"
                              variant="outline"
                              disabled={actionLoading === cita.id}
                              onClick={() => handleConfirmar(cita.id)}
                              className="text-xs"
                            >
                              <Check className="size-3 text-emerald-600" />
                              <span>Confirmar</span>
                            </Button>
                          )}

                          {/* Check-In a Sala de Espera (Recepción / Admin) */}
                          {cita.estado === "CONFIRMADA" && isReception && (
                            <Button
                              size="xs"
                              variant="secondary"
                              disabled={actionLoading === cita.id}
                              onClick={() => handleCheckIn(cita.id)}
                              className="text-xs"
                            >
                              <LogIn className="size-3 text-purple-600" />
                              <span>Check-In</span>
                            </Button>
                          )}

                          {/* Iniciar Consulta Médica */}
                          {cita.estado === "EN_SALA_DE_ESPERA" && (isOwnerDoctor || currentUser.role === "ADMIN") && (
                            <Button
                              size="xs"
                              className="bg-blue-600 hover:bg-blue-700 text-white text-xs"
                              onClick={() => alert(`Iniciando consulta para paciente ${cita.paciente.nombre} ${cita.paciente.apellido}.`)}
                            >
                              <Stethoscope className="size-3" />
                              <span>Atender</span>
                            </Button>
                          )}

                          {/* Cancelación de Cita */}
                          {cita.estado !== "CANCELADA" && cita.estado !== "REALIZADA" && (isReception || isOwnerDoctor || isOwnerPatient) && (
                            <Button
                              size="xs"
                              variant="ghost"
                              disabled={actionLoading === cita.id}
                              onClick={() => handleCancelar(cita.id)}
                              className="text-destructive hover:bg-destructive/10 text-xs"
                            >
                              <X className="size-3" />
                              <span>Cancelar</span>
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
