"use client";

import { useState } from "react";
import { cancelarCitaAction } from "@/app/actions/citas";
import { useRouter } from "next/navigation";

interface DemoRbacTesterProps {
  citas: Array<{
    id: string;
    motivo: string;
    servicio: string;
    estado: string;
    medico: { nombre: string; apellido: string };
    paciente: { nombre: string; apellido: string };
  }>;
}

export function DemoRbacTester({ citas }: DemoRbacTesterProps) {
  const router = useRouter();
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [responseMsg, setResponseMsg] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const handleCancelar = async (citaId: string) => {
    setLoadingId(citaId);
    setResponseMsg(null);

    const res = await cancelarCitaAction({ citaId, motivo: "Cancelación de prueba" });

    if (res.success) {
      setResponseMsg({
        type: "success",
        text: `✅ Cita ${res.data.citaId} cancelada exitosamente con permisos válidos.`,
      });
      router.refresh();
    } else {
      setResponseMsg({
        type: "error",
        text: `🚫 Bloqueado por RBAC/ABAC: ${res.error}`,
      });
      router.refresh();
    }
    setLoadingId(null);
  };

  return (
    <div className="space-y-4 rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <div className="flex items-center justify-between">
        <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
          🧪 Prueba de Autorización RBAC / ABAC (Acción de Citas)
        </h3>
      </div>

      <p className="text-xs text-zinc-500 dark:text-zinc-400">
        Prueba a cancelar una cita con tu usuario actual. Si tu rol o atributos (médico asignado,
        especialidad de servicio o dueño de la cita) no cumplen la regla, el middleware de
        Server Actions bloqueará la acción y registrará el incidente en el AuditLog.
      </p>

      {responseMsg && (
        <div
          className={`rounded-lg p-3 text-sm ${
            responseMsg.type === "success"
              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
              : "bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300"
          }`}
        >
          {responseMsg.text}
        </div>
      )}

      <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
        {citas.length === 0 ? (
          <p className="py-3 text-sm text-zinc-500">No hay citas registradas en la base de datos.</p>
        ) : (
          citas.map((c) => (
            <div key={c.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="text-sm">
                <span className="font-medium text-zinc-800 dark:text-zinc-200">{c.motivo}</span>
                <span className="ml-2 rounded bg-zinc-100 px-2 py-0.5 text-xs text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                  {c.servicio}
                </span>
                <span
                  className={`ml-2 rounded px-2 py-0.5 text-xs font-semibold ${
                    c.estado === "CANCELADA"
                      ? "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300"
                      : "bg-green-100 text-green-700 dark:bg-green-950/60 dark:text-green-300"
                  }`}
                >
                  {c.estado}
                </span>
                <div className="text-xs text-zinc-500 dark:text-zinc-400">
                  Médico: {c.medico.nombre} {c.medico.apellido} | Paciente: {c.paciente.nombre} {c.paciente.apellido}
                </div>
              </div>

              {c.estado !== "CANCELADA" && (
                <button
                  onClick={() => handleCancelar(c.id)}
                  disabled={loadingId === c.id}
                  className="inline-flex items-center justify-center rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100 disabled:opacity-50 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-400 dark:hover:bg-red-950/50"
                >
                  {loadingId === c.id ? "Validando..." : "Intentar Cancelar Cita"}
                </button>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
