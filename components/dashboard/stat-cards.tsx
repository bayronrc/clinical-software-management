import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar, Users, Clock, AlertTriangle, CheckCircle2, DollarSign } from "lucide-react";

interface StatCardsProps {
  role: string;
  totalCitas: number;
  enSala: number;
  confirmadas: number;
  realizadas: number;
  totalPenalizacionesMonto: number;
}

export function StatCards({
  role,
  totalCitas,
  enSala,
  confirmadas,
  realizadas,
  totalPenalizacionesMonto,
}: StatCardsProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {/* Tarjeta 1: Citas del Día */}
      <Card className="border-border/60 shadow-xs">
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-xs font-medium text-muted-foreground">
            {role === "PACIENTE" ? "Mis Citas Agendadas" : "Citas Programadas"}
          </CardTitle>
          <div className="flex size-8 items-center justify-center rounded-lg bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-400">
            <Calendar className="size-4" />
          </div>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{totalCitas}</div>
          <p className="text-xs text-muted-foreground mt-1">Bloques de 15 minutos</p>
        </CardContent>
      </Card>

      {/* Tarjeta 2: En Sala de Espera / Check-in */}
      <Card className="border-border/60 shadow-xs">
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-xs font-medium text-muted-foreground">
            En Sala de Espera
          </CardTitle>
          <div className="flex size-8 items-center justify-center rounded-lg bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-400">
            <Users className="size-4" />
          </div>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{enSala}</div>
          <p className="text-xs text-muted-foreground mt-1">Pacientes con check-in listo</p>
        </CardContent>
      </Card>

      {/* Tarjeta 3: Atendidas / Realizadas */}
      <Card className="border-border/60 shadow-xs">
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-xs font-medium text-muted-foreground">
            Consultas Realizadas
          </CardTitle>
          <div className="flex size-8 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400">
            <CheckCircle2 className="size-4" />
          </div>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{realizadas}</div>
          <p className="text-xs text-muted-foreground mt-1">Con expediente actualizado</p>
        </CardContent>
      </Card>

      {/* Tarjeta 4: Multas / Penalizaciones Pendientes */}
      <Card className="border-border/60 shadow-xs">
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-xs font-medium text-muted-foreground">
            {role === "PACIENTE" ? "Mi Saldo Pendiente" : "Cargos por Inasistencia"}
          </CardTitle>
          <div className="flex size-8 items-center justify-center rounded-lg bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-400">
            <DollarSign className="size-4" />
          </div>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">
            ${totalPenalizacionesMonto.toFixed(2)}
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            {role === "ADMIN" ? "Solo Admin puede exonerar" : "Cancelaciones tardías / no-show"}
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
