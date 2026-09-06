"use client";

import * as React from "react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarRail,
} from "@/components/ui/sidebar";
import { NavMain } from "@/components/nav-main";
import { NavProjects } from "@/components/nav-projects";
import { NavUser } from "@/components/nav-user";
import { TeamSwitcher } from "@/components/team-switcher";
import {
  Activity,
  Calendar,
  Users,
  FileText,
  DollarSign,
  ShieldCheck,
  HeartPulse,
  Baby,
  Stethoscope,
} from "lucide-react";

export interface ClinicalUserProps {
  id: string;
  email: string;
  nombre: string;
  apellido: string;
  role: string;
  permissions: string[];
  servicio?: string | null;
  shift?: "MORNING" | "AFTERNOON" | "NIGHT" | null;
  pacienteId?: string | null;
}

interface ClinicalAppSidebarProps extends React.ComponentProps<typeof Sidebar> {
  user: ClinicalUserProps;
}

export function ClinicalAppSidebar({ user, ...props }: ClinicalAppSidebarProps) {
  const teams = [
    {
      name: "MediSync Central",
      logo: <Activity className="size-4" />,
      plan: "Hospital Principal",
    },
    {
      name: "Unidad Cardiovascular",
      logo: <HeartPulse className="size-4" />,
      plan: "Piso 3 · Cardiología",
    },
    {
      name: "Unidad Materno Infantil",
      logo: <Baby className="size-4" />,
      plan: "Piso 2 · Pediatría",
    },
  ];

  const navMain = [
    {
      title: "Agenda & Citas",
      url: "#agenda",
      icon: <Calendar className="size-4" />,
      isActive: true,
      items: [
        {
          title: user.role === "PACIENTE" ? "Mis Citas Programadas" : "Agenda Operativa Hoy",
          url: "#agenda",
        },
        {
          title: "Slots de 15 Minutos",
          url: "#agenda",
        },
      ],
    },
    ...(user.role !== "PACIENTE"
      ? [
          {
            title: "Gestión de Pacientes",
            url: "#pacientes",
            icon: <Users className="size-4" />,
            items: [
              {
                title: "Padrón & Admisión EPS",
                url: "#pacientes",
              },
              {
                title: "Sala de Espera (Check-In)",
                url: "#agenda",
              },
            ],
          },
        ]
      : []),
    ...(user.role === "ADMIN" || user.role === "MEDICO" || user.role === "ENFERMERO"
      ? [
          {
            title: "Atención Médica",
            url: "#agenda",
            icon: <FileText className="size-4" />,
            items: [
              {
                title: "Consultas en Curso",
                url: "#agenda",
              },
              {
                title: "Historias Clínicas",
                url: "#agenda",
              },
            ],
          },
        ]
      : []),
    {
      title: user.role === "PACIENTE" ? "Estado de Cuenta" : "Penalizaciones & Caja",
      url: "#penalizaciones",
      icon: <DollarSign className="size-4" />,
      items: [
        {
          title: user.role === "PACIENTE" ? "Mis Cargos Pendientes" : "Control de Multas No-Show",
          url: "#penalizaciones",
        },
        ...(user.role === "ADMIN"
          ? [
              {
                title: "Exoneraciones de Administrador",
                url: "#penalizaciones",
              },
            ]
          : []),
      ],
    },
    ...(user.role === "ADMIN"
      ? [
          {
            title: "Seguridad & Auditoría",
            url: "#auditoria",
            icon: <ShieldCheck className="size-4" />,
            items: [
              {
                title: "Trazabilidad Inmutable",
                url: "#auditoria",
              },
              {
                title: "Logs ABAC / RBAC",
                url: "#auditoria",
              },
            ],
          },
        ]
      : []),
  ];

  const services = [
    {
      name: "Cardiología",
      url: "#agenda",
      icon: <HeartPulse className="size-4 text-rose-500" />,
    },
    {
      name: "Pediatría",
      url: "#agenda",
      icon: <Baby className="size-4 text-teal-500" />,
    },
    {
      name: "Medicina General",
      url: "#agenda",
      icon: <Stethoscope className="size-4 text-blue-500" />,
    },
  ];

  const userData = {
    name: `${user.nombre} ${user.apellido}`,
    email: user.email,
    avatar: "",
    role: user.role,
    shift: user.shift,
    servicio: user.servicio,
  };

  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader>
        <TeamSwitcher teams={teams} />
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={navMain} />
        <NavProjects projects={services} />
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={userData} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
