import type { NextAuthConfig } from "next-auth";

export const authConfig: NextAuthConfig = {
  pages: {
    signIn: "/login",
  },
  session: {
    strategy: "jwt",
  },
  callbacks: {
    authorized({ auth, request: { nextUrl } }) {
      const isLoggedIn = !!auth?.user;
      const isAuthRoute = nextUrl.pathname.startsWith("/login");
      const isProtectedRoute =
        nextUrl.pathname.startsWith("/admin") ||
        nextUrl.pathname.startsWith("/citas") ||
        nextUrl.pathname.startsWith("/historias") ||
        nextUrl.pathname.startsWith("/pacientes");

      if (isAuthRoute) {
        if (isLoggedIn) {
          return Response.redirect(new URL("/", nextUrl));
        }
        return true;
      }

      if (isProtectedRoute) {
        if (isLoggedIn) return true;
        return false; // Auth.js redirige automáticamente a pages.signIn
      }

      return true;
    },
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.email = user.email!;
        token.nombre = user.nombre;
        token.apellido = user.apellido;
        token.role = user.role;
        token.permissions = user.permissions;
        token.servicio = user.servicio;
        token.shift = user.shift;
        token.pacienteId = user.pacienteId;
      }
      return token;
    },
    async session({ session, token }) {
      if (token && session.user) {
        session.user.id = token.id as string;
        session.user.email = token.email as string;
        session.user.nombre = token.nombre as string;
        session.user.apellido = token.apellido as string;
        session.user.role = token.role as string;
        session.user.permissions = (token.permissions as string[]) || [];
        session.user.servicio = (token.servicio as string) || null;
        session.user.shift = (token.shift as "MORNING" | "AFTERNOON" | "NIGHT" | null) || null;
        session.user.pacienteId = (token.pacienteId as string) || null;
      }
      return session;
    },
  },
  providers: [],
};
