"use client";

import * as React from "react";
import { buscarPacientesAction } from "@/app/actions/pacientes";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { AdmisionModal } from "@/components/dashboard/admision-modal";
import { Users, Search, ShieldCheck, HeartPulse, RefreshCw } from "lucide-react";

interface PacienteItem {
  id: string;
  tipoDocumento: string;
  dni: string;
  nombre: string;
  apellido: string;
  telefono?: string | null;
  eps?: string;
  regimen?: string;
  estadoAfiliacion?: string;
  numeroAfiliacion?: string | null;
}

interface PacientesTableProps {
  initialPacientes?: PacienteItem[];
  currentUserRole: string;
}

export function PacientesTable({
  initialPacientes = [],
  currentUserRole,
}: PacientesTableProps) {
  const [pacientes, setPacientes] = React.useState<PacienteItem[]>(initialPacientes);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [searching, setSearching] = React.useState(false);

  const canAdmit = currentUserRole === "RECEPCIONISTA" || currentUserRole === "ADMIN";

  const handleSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!searchQuery.trim()) {
      setPacientes(initialPacientes);
      return;
    }

    setSearching(true);
    const res = await buscarPacientesAction({ query: searchQuery });
    setSearching(false);

    if (res.success && res.data) {
      setPacientes(res.data);
    }
  };

  const handleClear = () => {
    setSearchQuery("");
    setPacientes(initialPacientes);
  };

  return (
    <Card className="border-border/60 shadow-xs">
      <CardHeader>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <Users className="size-4 text-blue-600 dark:text-blue-400" />
              <CardTitle className="text-base font-semibold">Padrón de Pacientes y Admisión</CardTitle>
            </div>
            <CardDescription className="text-xs">
              Búsqueda en tiempo real por documento o apellidos, validación de EPS y gestión de coberturas.
            </CardDescription>
          </div>

          {canAdmit && <AdmisionModal onSuccess={() => handleSearch()} />}
        </div>

        {/* Barra de Búsqueda Predictiva */}
        <form onSubmit={handleSearch} className="mt-3 flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
            <Input
              placeholder="Buscar por DNI, CE, Pasaporte, Nombres o Apellidos..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 text-xs h-9"
            />
          </div>
          <Button type="submit" disabled={searching} className="text-xs h-9 gap-1">
            {searching ? <RefreshCw className="size-3.5 animate-spin" /> : <Search className="size-3.5" />}
            <span>Buscar</span>
          </Button>
          {searchQuery && (
            <Button
              type="button"
              variant="outline"
              onClick={handleClear}
              className="text-xs h-9"
            >
              Limpiar
            </Button>
          )}
        </form>
      </CardHeader>

      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow className="text-xs">
              <TableHead className="w-[160px]">Documento</TableHead>
              <TableHead>Paciente</TableHead>
              <TableHead>EPS / Aseguradora</TableHead>
              <TableHead>Régimen</TableHead>
              <TableHead>Estado Afiliación</TableHead>
              <TableHead>Teléfono</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {pacientes.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="h-28 text-center text-xs text-muted-foreground">
                  <div className="flex flex-col items-center justify-center gap-2">
                    <HeartPulse className="size-6 text-muted-foreground/50" />
                    <span>No se encontraron pacientes registrados con el criterio de búsqueda.</span>
                    {canAdmit && (
                      <AdmisionModal
                        triggerButton={
                          <Button variant="outline" size="sm" className="text-xs mt-1">
                            Admitir nuevo paciente ahora
                          </Button>
                        }
                        onSuccess={() => handleSearch()}
                      />
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              pacientes.map((p) => (
                <TableRow key={p.id} className="text-xs">
                  <TableCell className="font-mono font-medium">
                    <span className="text-[11px] text-muted-foreground mr-1">{p.tipoDocumento}</span>
                    {p.dni}
                  </TableCell>
                  <TableCell className="font-semibold text-foreground">
                    {p.nombre} {p.apellido}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1.5">
                      <ShieldCheck className="size-3.5 text-emerald-600" />
                      <span className="font-medium">{p.eps || "PARTICULAR"}</span>
                    </div>
                    {p.numeroAfiliacion && (
                      <span className="text-[10px] text-muted-foreground font-mono">
                        N°: {p.numeroAfiliacion}
                      </span>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="text-[10px] font-normal py-0">
                      {p.regimen || "PARTICULAR"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={p.estadoAfiliacion === "ACTIVO" ? "secondary" : "outline"}
                      className="text-[10px] font-semibold py-0"
                    >
                      {p.estadoAfiliacion || "ACTIVO"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {p.telefono || "Sin registrar"}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
