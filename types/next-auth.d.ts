import { DefaultSession } from "next-auth";
import { JWT as DefaultJWT } from "next-auth/jwt";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      email: string;
      nombre: string;
      apellido: string;
      role: string;
      permissions: string[];
      servicio: string | null;
      shift: "MORNING" | "AFTERNOON" | "NIGHT" | null;
      pacienteId: string | null;
    } & DefaultSession["user"];
  }

  interface User {
    id: string;
    email: string;
    nombre: string;
    apellido: string;
    role: string;
    permissions: string[];
    servicio: string | null;
    shift: "MORNING" | "AFTERNOON" | "NIGHT" | null;
    pacienteId: string | null;
  }
}

declare module "next-auth/jwt" {
  interface JWT extends DefaultJWT {
    id: string;
    email: string;
    nombre: string;
    apellido: string;
    role: string;
    permissions: string[];
    servicio: string | null;
    shift: "MORNING" | "AFTERNOON" | "NIGHT" | null;
    pacienteId: string | null;
  }
}
