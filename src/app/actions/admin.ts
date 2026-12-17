"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { purgeExpiredFamilies } from "@/lib/purge";
import { db } from "@/lib/db";
import { getInterests } from "@/lib/interests-db";
import type { FormState } from "./auth";

export async function purgeNow() {
  const user = await requireUser();
  if (!user.isAdmin) redirect("/familles");
  await purgeExpiredFamilies();
  revalidatePath("/admin");
}

async function requireSiteAdmin() {
  const user = await requireUser("/admin");
  if (!user.isAdmin) redirect("/familles");
  return user;
}

const slug = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "").slice(0, 24);

/** Ajoute un centre d'intérêt (ou ré-affiche un intérêt masqué du même nom). */
export async function addInterest(_: FormState, fd: FormData): Promise<FormState> {
  await requireSiteAdmin();
  const label = String(fd.get("label") || "").trim().slice(0, 30);
  const key = slug(label);
  if (label.length < 2 || !key) return { error: "Donne un nom d’au moins 2 lettres." };
  const all = await getInterests({ includeHidden: true });
  const existing = all.find((i) => i.key === key);
  if (existing && !existing.hidden) return { error: "Cet intérêt existe déjà." };
  if (existing) await db.interest.update({ where: { key }, data: { hidden: false, label } });
  else await db.interest.create({ data: { key, label, order: all.length } });
  revalidatePath("/admin");
  return { ok: `« ${label} » ajouté : les membres peuvent le cocher dès maintenant.` };
}

/** Masque / ré-affiche un intérêt (les profils qui l'ont déjà coché le gardent). */
export async function toggleInterest(key: string) {
  await requireSiteAdmin();
  const i = await db.interest.findUnique({ where: { key } });
  if (i) await db.interest.update({ where: { key }, data: { hidden: !i.hidden } });
  revalidatePath("/admin");
}
