import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import { db } from "./db";

const COOKIE = "sss_session";
const secret = () => new TextEncoder().encode(process.env.JWT_SECRET || "dev-secret-change-me-dev-secret-change-me");

export async function createSession(userId: string) {
  const token = await new SignJWT({ sub: userId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secret());
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.COOKIE_SECURE === "true",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function destroySession() {
  (await cookies()).delete(COOKIE);
}

export async function currentUser() {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    if (!payload.sub) return null;
    return await db.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, name: true, email: true, isAdmin: true },
    });
  } catch {
    return null;
  }
}

export async function requireUser(next?: string) {
  const u = await currentUser();
  if (!u) redirect("/connexion" + (next ? `?next=${encodeURIComponent(next)}` : ""));
  return u;
}

/** Vérifie que l'utilisateur est membre de la famille ; renvoie famille + membres. */
export async function requireMember(familyId: string) {
  const user = await requireUser(`/familles/${familyId}`);
  const family = await db.family.findUnique({
    where: { id: familyId },
    include: {
      members: { include: { user: { select: { id: true, name: true } } }, orderBy: { joinedAt: "asc" } },
      admin: { select: { id: true, name: true } },
    },
  });
  if (!family || !family.members.some((m) => m.userId === user.id)) redirect("/familles");
  const me = family.members.find((m) => m.userId === user.id)!;
  return { user, family, me, isFamilyAdmin: family.adminId === user.id };
}
