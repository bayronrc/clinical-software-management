"use client";

import { useActionState, useState } from "react";
import { loginAction, LoginState } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Activity,
  ShieldCheck,
  UserCheck,
  Stethoscope,
  Users,
  KeyRound,
  Sparkles,
  Lock,
  ArrowRight,
  HeartPulse,
} from "lucide-react";

export function LoginForm() {
  const [state, formAction, isPending] = useActionState<LoginState, FormData>(
    loginAction,
    {}
  );

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const fillCredentials = (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword("Password123!");
  };

  return (
    <div className="grid min-h-screen w-full lg:grid-cols-2 bg-background">
      {/* Panel Izquierdo: Branding Clínico e Institucional (Estilo login-04) */}
      <div className="relative hidden flex-col justify-between bg-zinc-950 p-10 text-white lg:flex border-r border-border">
        <div className="absolute inset-0 bg-radial-[at_top_left] from-blue-950/50 via-zinc-950 to-zinc-950" />
        
        {/* Header de Marca */}
        <div className="relative z-10 flex items-center gap-3 text-lg font-semibold tracking-tight">
          <div className="flex size-10 items-center justify-center rounded-xl bg-blue-600 text-white shadow-lg shadow-blue-500/20">
            <Activity className="size-6" />
          </div>
          <div>
            <span className="text-xl font-bold tracking-tight">MediSync Clinic</span>
            <p className="text-xs text-zinc-400 font-normal">Plataforma Hospitalaria & ABAC</p>
          </div>
        </div>

        {/* Cita Institucional y Valores Clínicos */}
        <div className="relative z-10 space-y-6 max-w-lg">
          <div className="inline-flex items-center gap-2 rounded-full border border-blue-500/30 bg-blue-500/10 px-3 py-1 text-xs text-blue-400 backdrop-blur">
            <Sparkles className="size-3.5" />
            <span>Arquitectura Next.js 16 + Prisma 7 + PostgreSQL</span>
          </div>
          <blockquote className="space-y-2">
            <p className="text-lg font-medium leading-relaxed text-zinc-200">
              &ldquo;Transformando la gestión médica: asignación de agenda en 15 minutos, 
              control de ausentismo con políticas de no-show y trazabilidad clínica inmutable.&rdquo;
            </p>
            <footer className="text-xs text-zinc-400">
              Centro Médico Especializado &bull; Departamento de Informática Médica
            </footer>
          </blockquote>

          {/* Accesos Rápidos para Demostración */}
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/90 p-4 shadow-sm backdrop-blur">
            <div className="flex items-center justify-between pb-2 border-b border-zinc-800">
              <div className="flex items-center gap-2 text-xs font-semibold text-zinc-200">
                <KeyRound className="size-3.5 text-blue-400" />
                <span>Cuentas de Prueba Rápidas (1 Clic)</span>
              </div>
              <span className="text-[10px] text-zinc-400 font-mono">Password123!</span>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                onClick={() => fillCredentials("admin@clinica.com")}
                className="flex items-center gap-2 rounded-lg border border-zinc-700/80 bg-zinc-800/80 p-2 text-left text-zinc-200 transition hover:bg-zinc-700 hover:border-blue-500"
              >
                <ShieldCheck className="size-4 text-emerald-400 shrink-0" />
                <div className="min-w-0">
                  <p className="font-semibold truncate">Admin Global</p>
                  <p className="text-[10px] text-zinc-400 truncate">Control total & logs</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => fillCredentials("cardiologo@clinica.com")}
                className="flex items-center gap-2 rounded-lg border border-zinc-700/80 bg-zinc-800/80 p-2 text-left text-zinc-200 transition hover:bg-zinc-700 hover:border-blue-500"
              >
                <HeartPulse className="size-4 text-rose-400 shrink-0" />
                <div className="min-w-0">
                  <p className="font-semibold truncate">Cardiólogo</p>
                  <p className="text-[10px] text-zinc-400 truncate">Turno Mañana</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => fillCredentials("pediatra@clinica.com")}
                className="flex items-center gap-2 rounded-lg border border-zinc-700/80 bg-zinc-800/80 p-2 text-left text-zinc-200 transition hover:bg-zinc-700 hover:border-blue-500"
              >
                <Stethoscope className="size-4 text-teal-400 shrink-0" />
                <div className="min-w-0">
                  <p className="font-semibold truncate">Pediatra</p>
                  <p className="text-[10px] text-zinc-400 truncate">Turno Tarde</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => fillCredentials("recepcion@clinica.com")}
                className="flex items-center gap-2 rounded-lg border border-zinc-700/80 bg-zinc-800/80 p-2 text-left text-zinc-200 transition hover:bg-zinc-700 hover:border-blue-500"
              >
                <Users className="size-4 text-amber-400 shrink-0" />
                <div className="min-w-0">
                  <p className="font-semibold truncate">Recepción</p>
                  <p className="text-[10px] text-zinc-400 truncate">Check-In & Cobros</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => fillCredentials("paciente@clinica.com")}
                className="col-span-2 flex items-center justify-between rounded-lg border border-zinc-700/80 bg-zinc-800/80 p-2 text-left text-zinc-200 transition hover:bg-zinc-700 hover:border-blue-500"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <UserCheck className="size-4 text-purple-400 shrink-0" />
                  <div>
                    <p className="font-semibold truncate">Portal Paciente (DNI 12345678A)</p>
                    <p className="text-[10px] text-zinc-400">Confirmación y estado de cuenta</p>
                  </div>
                </div>
                <ArrowRight className="size-3.5 text-zinc-400" />
              </button>
            </div>
          </div>
        </div>

        {/* Footer institucional */}
        <div className="relative z-10 flex items-center justify-between text-xs text-zinc-500">
          <span>&copy; 2026 MediSync Health Systems</span>
          <span className="flex items-center gap-1.5 font-mono">
            <Lock className="size-3 text-emerald-500" /> Cifrado Bcrypt &bull; RBAC/ABAC
          </span>
        </div>
      </div>

      {/* Panel Derecho: Card de Autenticación shadcn */}
      <div className="flex flex-col items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md space-y-6">
          <Card className="border-border/60 shadow-lg">
            <CardHeader className="space-y-1 text-center">
              <div className="flex justify-center mb-2 lg:hidden">
                <div className="flex size-10 items-center justify-center rounded-xl bg-blue-600 text-white">
                  <Activity className="size-6" />
                </div>
              </div>
              <CardTitle className="text-2xl font-bold tracking-tight">Iniciar Sesión</CardTitle>
              <CardDescription className="text-xs">
                Ingresa tus credenciales profesionales o de paciente
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-4">
              {state?.error && (
                <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive dark:bg-destructive/20 font-medium">
                  {state.error}
                </div>
              )}

              <form action={formAction} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email" className="text-xs">Correo Electrónico</Label>
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    required
                    autoComplete="email"
                    placeholder="ej. cardiologo@clinica.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="h-10 text-sm"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="password" className="text-xs">Contraseña</Label>
                    <span className="text-[11px] text-muted-foreground">Demo: Password123!</span>
                  </div>
                  <Input
                    id="password"
                    name="password"
                    type="password"
                    required
                    autoComplete="current-password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="h-10 text-sm"
                  />
                </div>

                <Button
                  type="submit"
                  disabled={isPending}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white h-10 text-sm font-semibold transition shadow-sm"
                >
                  {isPending ? "Validando sesión..." : "Entrar al Sistema"}
                </Button>
              </form>

              <Separator className="my-4" />

              <div className="rounded-lg border border-border bg-muted/40 p-3 text-[11px] text-muted-foreground">
                <p className="font-semibold text-foreground flex items-center gap-1.5">
                  <ShieldCheck className="size-3.5 text-blue-500" />
                  Auditoría Hospitalaria Activa:
                </p>
                <p className="mt-1 leading-relaxed">
                  Cada intento de autenticación y consulta clínica es registrado con dirección IP y contexto de seguridad.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
