"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { admitirPacienteAction, getEpsCatalogoAction } from "@/app/actions/pacientes";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { UserPlus, ShieldCheck, HeartPulse, AlertCircle, CheckCircle2 } from "lucide-react";

interface AdmisionModalProps {
  onSuccess?: () => void;
  triggerButton?: React.ReactNode;
}

export function AdmisionModal({ onSuccess, triggerButton }: AdmisionModalProps) {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [epsList, setEpsList] = React.useState<{ id: string; codigo: string; nombre: string }[]>([]);
  const [feedback, setFeedback] = React.useState<{ type: "success" | "error"; text: string } | null>(null);

  // Form states
  const [tipoDocumento, setTipoDocumento] = React.useState<string>("DNI");
  const [dni, setDni] = React.useState("");
  const [nombre, setNombre] = React.useState("");
  const [apellido, setApellido] = React.useState("");
  const [fechaNacimiento, setFechaNacimiento] = React.useState("");
  const [genero, setGenero] = React.useState("MASCULINO");
  const [telefono, setTelefono] = React.useState("");
  const [epsId, setEpsId] = React.useState<string>("");
  const [numeroAfiliacion, setNumeroAfiliacion] = React.useState("");
  const [regimen, setRegimen] = React.useState<string>("PARTICULAR");

  // Cargar catálogo de EPS al abrir el diálogo
  React.useEffect(() => {
    if (open) {
      getEpsCatalogoAction({}).then((res) => {
        if (res.success && res.data) {
          setEpsList(res.data);
          // Si hay EPS, seleccionar PARTICULAR por defecto si existe
          const part = res.data.find((e) => e.codigo === "PARTICULAR");
          if (part && !epsId) {
            setEpsId(part.id);
          }
        }
      });
    }
  }, [open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setFeedback(null);

    const res = await admitirPacienteAction({
      tipoDocumento: tipoDocumento as any,
      dni,
      nombre,
      apellido,
      fechaNacimiento,
      genero: genero as any,
      telefono: telefono || undefined,
      epsId: epsId || undefined,
      numeroAfiliacion: numeroAfiliacion || undefined,
      regimen: regimen as any,
      estadoAfiliacion: "ACTIVO",
    });

    setLoading(false);

    if (res.success) {
      setFeedback({
        type: "success",
        text: `Paciente admitido con éxito: ${res.data.nombreCompleto} (${res.data.documento}) - EPS: ${res.data.eps}`,
      });
      setTimeout(() => {
        setOpen(false);
        setFeedback(null);
        setDni("");
        setNombre("");
        setApellido("");
        setFechaNacimiento("");
        setTelefono("");
        setNumeroAfiliacion("");
        router.refresh();
        onSuccess?.();
      }, 1500);
    } else {
      setFeedback({ type: "error", text: res.error });
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={
        triggerButton ? (
          triggerButton as React.ReactElement
        ) : (
          <Button className="bg-blue-600 hover:bg-blue-700 text-white gap-2 text-xs font-semibold shadow-xs">
            <UserPlus className="size-4" />
            <span>Admitir Nuevo Paciente</span>
          </Button>
        )
      } />
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400">
            <HeartPulse className="size-5" />
            <DialogTitle className="text-lg font-bold">Módulo de Admisión Clínica</DialogTitle>
          </div>
          <DialogDescription className="text-xs">
            Registro formal del paciente, validación algorítmica de documento y cobertura de salud.
          </DialogDescription>
        </DialogHeader>

        {feedback && (
          <div
            className={`flex items-center gap-2 rounded-lg p-3 text-xs font-medium ${
              feedback.type === "success"
                ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
                : "bg-destructive/10 text-destructive border border-destructive/20"
            }`}
          >
            {feedback.type === "success" ? (
              <CheckCircle2 className="size-4 shrink-0" />
            ) : (
              <AlertCircle className="size-4 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {/* Tipo de Documento */}
            <div className="space-y-1.5">
              <Label htmlFor="tipoDocumento" className="text-xs">Tipo de Documento</Label>
              <Select value={tipoDocumento} onValueChange={(val) => val && setTipoDocumento(val)}>
                <SelectTrigger id="tipoDocumento" className="text-xs h-9">
                  <SelectValue placeholder="Tipo" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="DNI">DNI (8 dígitos)</SelectItem>
                  <SelectItem value="CE">Carné de Extranjería (CE)</SelectItem>
                  <SelectItem value="PASAPORTE">Pasaporte</SelectItem>
                  <SelectItem value="TI">Tarjeta de Identidad (TI)</SelectItem>
                  <SelectItem value="RC">Registro Civil (RC)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Número de Documento */}
            <div className="sm:col-span-2 space-y-1.5">
              <Label htmlFor="dni" className="text-xs">N° de Documento</Label>
              <Input
                id="dni"
                required
                placeholder={tipoDocumento === "DNI" ? "87654321" : "Número oficial"}
                value={dni}
                onChange={(e) => setDni(e.target.value)}
                className="text-xs h-9"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Nombres */}
            <div className="space-y-1.5">
              <Label htmlFor="nombre" className="text-xs">Nombres</Label>
              <Input
                id="nombre"
                required
                placeholder="ej. Juan Carlos"
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                className="text-xs h-9"
              />
            </div>

            {/* Apellidos */}
            <div className="space-y-1.5">
              <Label htmlFor="apellido" className="text-xs">Apellidos</Label>
              <Input
                id="apellido"
                required
                placeholder="ej. Pérez Gómez"
                value={apellido}
                onChange={(e) => setApellido(e.target.value)}
                className="text-xs h-9"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {/* Fecha Nacimiento */}
            <div className="space-y-1.5">
              <Label htmlFor="fechaNacimiento" className="text-xs">Fecha de Nacimiento</Label>
              <Input
                id="fechaNacimiento"
                type="date"
                required
                value={fechaNacimiento}
                onChange={(e) => setFechaNacimiento(e.target.value)}
                className="text-xs h-9"
              />
            </div>

            {/* Género */}
            <div className="space-y-1.5">
              <Label htmlFor="genero" className="text-xs">Género</Label>
              <Select value={genero} onValueChange={(val) => val && setGenero(val)}>
                <SelectTrigger id="genero" className="text-xs h-9">
                  <SelectValue placeholder="Género" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="MASCULINO">Masculino</SelectItem>
                  <SelectItem value="FEMENINO">Femenino</SelectItem>
                  <SelectItem value="OTRO">Otro</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Teléfono */}
            <div className="space-y-1.5">
              <Label htmlFor="telefono" className="text-xs">Teléfono de Contacto</Label>
              <Input
                id="telefono"
                placeholder="+57 300 123 4567"
                value={telefono}
                onChange={(e) => setTelefono(e.target.value)}
                className="text-xs h-9"
              />
            </div>
          </div>

          {/* Sección EPS y Cobertura */}
          <div className="rounded-lg border border-border p-3.5 bg-muted/20 space-y-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="size-4 text-emerald-600" />
              <span className="text-xs font-semibold text-foreground">Cobertura y Aseguramiento (EPS)</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* EPS */}
              <div className="space-y-1.5">
                <Label htmlFor="eps" className="text-xs">Entidad EPS</Label>
                <Select value={epsId} onValueChange={(val) => val && setEpsId(val)}>
                  <SelectTrigger id="eps" className="text-xs h-9">
                    <SelectValue placeholder="Seleccionar EPS" />
                  </SelectTrigger>
                  <SelectContent>
                    {epsList.map((e) => (
                      <SelectItem key={e.id} value={e.id}>
                        {e.nombre}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Régimen */}
              <div className="space-y-1.5">
                <Label htmlFor="regimen" className="text-xs">Régimen</Label>
                <Select value={regimen} onValueChange={(val) => val && setRegimen(val)}>
                  <SelectTrigger id="regimen" className="text-xs h-9">
                    <SelectValue placeholder="Régimen" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PARTICULAR">Particular</SelectItem>
                    <SelectItem value="CONTRIBUTIVO">Contributivo</SelectItem>
                    <SelectItem value="SUBSIDIADO">Subsidiado</SelectItem>
                    <SelectItem value="PREPAGADA">Medicina Prepagada</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* N° Afiliación */}
              <div className="space-y-1.5">
                <Label htmlFor="afiliacion" className="text-xs">N° Póliza / Afiliación</Label>
                <Input
                  id="afiliacion"
                  placeholder="ej. POL-994821"
                  value={numeroAfiliacion}
                  onChange={(e) => setNumeroAfiliacion(e.target.value)}
                  className="text-xs h-9"
                />
              </div>
            </div>
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={loading}
              className="text-xs h-9"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={loading}
              className="bg-blue-600 hover:bg-blue-700 text-white text-xs h-9 font-semibold"
            >
              {loading ? "Registrando admisión..." : "Guardar y Admitir"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
