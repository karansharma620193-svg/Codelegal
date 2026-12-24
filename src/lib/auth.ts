import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { col } from "./db";
import { readSession, signSession } from "./session";

export type User = {
  id: number; email: string; username: string; name: string;
  role: "user" | "admin"; rating: number; contests_played: number;
};

export const currentUser = cache(async (): Promise<User | null> => {
  const token = (await cookies()).get("session")?.value;
  const uid = token ? await readSession(token) : null;
  if (!uid) return null;
  return await col("users").findOne<User>({ id: uid },
    { projection: { _id: 0, id: 1, email: 1, username: 1, name: 1, role: 1, rating: 1, contests_played: 1 } });
});
export async function requireUser(next = "/") {
  const u = await currentUser();
  if (!u) redirect(`/login?next=${encodeURIComponent(next)}`);
  return u;
}
export async function requireAdmin() {
  const u = await requireUser("/admin");
  if (u.role !== "admin") redirect("/");
  return u;
}
export async function startSession(uid: number) {
  (await cookies()).set("session", await signSession(uid), {
    httpOnly: true, sameSite: "lax", path: "/", maxAge: 7 * 24 * 3600,
    secure: process.env.COOKIE_SECURE !== "false" && process.env.NODE_ENV === "production",
  });
}
export async function endSession() {
  (await cookies()).delete("session");
}
