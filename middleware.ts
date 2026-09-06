import NextAuth from "next-auth";
import { authConfig } from "./auth.config";

export default NextAuth(authConfig).auth;

export const config = {
  // Coincidir con todas las rutas excepto archivos estáticos de Next.js y rutas internas
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
