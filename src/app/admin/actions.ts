"use server";

import { cookies } from "next/headers";
import { ADMIN_COOKIE, getAdminSessionSecret } from "@/lib/admin-session";
import {
  ADMIN_SESSION_SECONDS,
  createAdminSession,
  credentialsMatch,
} from "@/lib/admin-credentials";

export async function adminLogin(password: string) {
  const expected = process.env.ADMIN_PASSWORD;
  const secret = getAdminSessionSecret();
  if (!secret || !credentialsMatch(password, expected)) {
    return { error: "Wrong password" };
  }

  const store = await cookies();
  store.set(
    ADMIN_COOKIE,
    createAdminSession(secret),
    {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: ADMIN_SESSION_SECONDS,
      path: "/admin",
    }
  );

  return { success: true };
}
