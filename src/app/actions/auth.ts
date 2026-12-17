"use server";
import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { createSession, destroySession } from "@/lib/auth";

export type FormState = { error?: string; ok?: string } | undefined;

const safeNext = (n: FormDataEntryValue | null) => {
  const s = typeof n === "string" ? n : "";
  return s.startsWith("/") && !s.startsWith("//") ? s : "/familles";
};

export async function login(_: FormState, fd: FormData): Promise<FormState> {
  const email = String(fd.get("email") || "").trim().toLowerCase();
  const password = String(fd.get("password") || "");
  const user = await db.user.findUnique({ where: { email } });
  if (!user || !(await bcrypt.compare(password, user.passwordHash)))
    return { error: "E-mail ou mot de passe incorrect." };
  await createSession(user.id);
  redirect(safeNext(fd.get("next")));
}

const RegisterSchema = z.object({
  name: z.string().trim().min(1, "Ton prénom est requis.").max(40),
  email: z.string().trim().toLowerCase().email("Cette adresse ne semble pas valide."),
  password: z.string().min(8, "8 caractères minimum, dont un chiffre.").regex(/\d/, "8 caractères minimum, dont un chiffre."),
});

export async function register(_: FormState, fd: FormData): Promise<FormState> {
  const parsed = RegisterSchema.safeParse({ name: fd.get("name"), email: fd.get("email"), password: fd.get("password") });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { name, email, password } = parsed.data;
  if (await db.user.findUnique({ where: { email } })) return { error: "Un compte existe déjà avec cet e-mail." };
  const count = await db.user.count();
  const user = await db.user.create({
    data: { name, email, passwordHash: await bcrypt.hash(password, 10), isAdmin: count === 0 },
  });
  await createSession(user.id);
  redirect(safeNext(fd.get("next")));
}

export async function logout() {
  await destroySession();
  redirect("/");
}
