"use server";

import { revalidatePath } from "next/cache";
import { signIn, signOut } from "@/auth";
import { AuthError } from "next-auth";

export async function authenticate(
  _prevState: string | undefined,
  formData: FormData,
): Promise<string | undefined> {
  try {
    revalidatePath("/dashboard", "layout");
    await signIn("credentials", {
      ...Object.fromEntries(formData),
      redirectTo: "/dashboard",
    });
  } catch (error) {
    if (error instanceof AuthError) {
      if (error.type === "CredentialsSignin") {
        return "Invalid email or password.";
      }

      return "Something went wrong. Please try again.";
    }

    throw error;
  }
}

export async function logout() {
  revalidatePath("/dashboard", "layout");
  await signOut({
    redirectTo: "/login",
  });
}