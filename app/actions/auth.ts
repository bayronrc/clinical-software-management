"use server";

import { signIn, signOut } from "@/auth";
import { AuthError } from "next-auth";

export interface LoginState {
  error?: string;
  success?: boolean;
}

export async function loginAction(
  prevState: LoginState | undefined,
  formData: FormData
): Promise<LoginState> {
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;

  if (!email || !password) {
    return { error: "Por favor ingresa email y contraseña." };
  }

  try {
    await signIn("credentials", {
      email,
      password,
      redirectTo: "/",
    });
    return { success: true };
  } catch (error) {
    if (error instanceof AuthError) {
      switch (error.type) {
        case "CredentialsSignin":
          return { error: "Credenciales inválidas. Verifica tu email y contraseña." };
        default:
          return { error: "Error al iniciar sesión. Inténtalo de nuevo." };
      }
    }
    // Next.js redirect lanza una excepción interna que debe re-propagarse
    throw error;
  }
}

export async function logoutAction() {
  await signOut({ redirectTo: "/login" });
}
