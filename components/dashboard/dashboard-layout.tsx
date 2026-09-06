"use client";

import * as React from "react";
import { ClinicalAppSidebar, ClinicalUserProps } from "@/components/clinical-app-sidebar";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Separator } from "@/components/ui/separator";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { Badge } from "@/components/ui/badge";
import { Stethoscope, Clock, ShieldCheck } from "lucide-react";

interface DashboardLayoutProps {
  user: ClinicalUserProps;
  children: React.ReactNode;
}

export function DashboardLayout({ user, children }: DashboardLayoutProps) {
  return (
    <SidebarProvider>
      <ClinicalAppSidebar user={user} />
      <SidebarInset>
        {/* Top Header con estilo shadcn sidebar-07 */}
        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between border-b border-border bg-background/95 px-4 backdrop-blur transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-14">
          <div className="flex items-center gap-3">
            <SidebarTrigger className="-ml-1" />
            <Separator
              orientation="vertical"
              className="mr-2 data-vertical:h-4 data-vertical:self-auto"
            />
            <Breadcrumb className="hidden sm:block">
              <BreadcrumbList>
                <BreadcrumbItem>
                  <BreadcrumbLink href="/">MediSync Clinic</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbPage>
                    {user.role === "MEDICO"
                      ? "Portal Médico"
                      : user.role === "RECEPCIONISTA"
                      ? "Control de Recepción"
                      : user.role === "PACIENTE"
                      ? "Mi Historial & Citas"
                      : "Administración Hospitalaria"}
                  </BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>

          {/* Indicadores contextuales clínicos en cabecera */}
          <div className="flex items-center gap-2">
            {user.servicio && (
              <Badge variant="outline" className="flex items-center gap-1.5 py-1 px-2.5 bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-200 dark:border-blue-900">
                <Stethoscope className="size-3.5" />
                <span className="text-xs font-semibold">{user.servicio}</span>
              </Badge>
            )}
            {user.shift && (
              <Badge variant="secondary" className="flex items-center gap-1.5 py-1 px-2.5 font-mono text-xs">
                <Clock className="size-3.5" />
                <span>Turno: {user.shift}</span>
              </Badge>
            )}
            <Badge variant="outline" className="hidden md:inline-flex items-center gap-1 py-1 px-2 text-xs font-medium">
              <ShieldCheck className="size-3.5 text-emerald-500" />
              <span>{user.role}</span>
            </Badge>
          </div>
        </header>

        {/* Contenido Principal */}
        <main className="flex-1 p-4 md:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto w-full">
          {children}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
