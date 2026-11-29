import "server-only";
import { cookies } from "next/headers";
import { verifyAdminSession } from "./admin-credentials";

export const ADMIN_COOKIE = "admin_auth";

export function getAdminSessionSecret() {
  const password = process.env.ADMIN_PASSWORD;
  return password ? JSON.stringify([password, process.env.ADMIN_SESSION_SECRET]) : undefined;
}

export async function isAdminAuthenticated() {
  const store = await cookies();
  return verifyAdminSession(
    store.get(ADMIN_COOKIE)?.value,
    getAdminSessionSecret()
  );
}

export async function requireAdmin() {
  if (!(await isAdminAuthenticated())) throw new Error("Unauthorized");
}
