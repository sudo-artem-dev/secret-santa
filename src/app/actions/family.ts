"use server";
import { randomBytes } from "crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser, requireMember } from "@/lib/auth";
import { draw, precheck } from "@/lib/draw";
import { getInterests } from "@/lib/interests-db";
import { sendInvites, sendDrawDone } from "@/lib/mail";
import type { FormState } from "./auth";

const code = () => randomBytes(6).toString("base64url").replace(/[-_]/g, "x").slice(0, 8).toUpperCase();

const CreateSchema = z.object({
  name: z.string().trim().min(2, "Donne un nom à ta famille.").max(60),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choisis une date."),
  time: z.string().regex(/^\d{2}:\d{2}$/).default("19:00"),
  budget: z.coerce.number().int().min(1).max(500),
});

/** "2026-12-24" + "19:00" interprété à l'heure de Paris */
function parisDate(date: string, time: string) {
  const naive = new Date(`${date}T${time}:00Z`);
  const parisStr = naive.toLocaleString("sv-SE", { timeZone: "Europe/Paris" }).replace(" ", "T") + "Z";
  const offset = new Date(parisStr).getTime() - naive.getTime();
  return new Date(naive.getTime() - offset);
}

export async function createFamily(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  const p = CreateSchema.safeParse({ name: fd.get("name"), date: fd.get("date"), time: fd.get("time") || "19:00", budget: fd.get("budget") });
  if (!p.success) return { error: p.error.issues[0].message };
  const eventDate = parisDate(p.data.date, p.data.time);
  if (eventDate.getTime() < Date.now()) return { error: "La date de l'échange doit être dans le futur." };
  const emails = String(fd.get("emails") || "")
    .split(/[\s,;]+/).map((e) => e.trim().toLowerCase()).filter((e) => z.string().email().safeParse(e).success);
  const family = await db.family.create({
    data: {
      name: p.data.name, eventDate, budget: p.data.budget, inviteCode: code(), adminId: user.id,
      members: { create: { userId: user.id } },
      invites: { create: [...new Set(emails)].map((email) => ({ email })) },
    },
  });
  if (emails.length) await sendInvites(family, user.name, emails).catch((e) => console.error("[mail]", e));
  redirect(`/familles/${family.id}?created=1`);
}

export async function inviteByEmail(familyId: string, _: FormState, fd: FormData): Promise<FormState> {
  const { family, user } = await requireMember(familyId);
  const emails = String(fd.get("emails") || "")
    .split(/[\s,;]+/).map((e) => e.trim().toLowerCase()).filter((e) => z.string().email().safeParse(e).success);
  if (!emails.length) return { error: "Aucune adresse valide." };
  for (const email of emails)
    await db.invite.upsert({ where: { familyId_email: { familyId, email } }, create: { familyId, email }, update: {} });
  const sent = await sendInvites(family, user.name, emails).catch(() => false);
  return { ok: sent ? `${emails.length} invitation(s) envoyée(s).` : `${emails.length} invitation(s) enregistrée(s). Partage aussi le lien !` };
}

export async function joinFamily(_: FormState, fd: FormData): Promise<FormState> {
  const raw = String(fd.get("code") || "").trim();
  const inviteCode = (raw.split("/").pop() || "").toUpperCase();
  const user = await requireUser(`/rejoindre/${inviteCode}`);
  const family = await db.family.findUnique({ where: { inviteCode } });
  if (!family) return { error: "Ce code ne correspond à aucune famille." };
  if (family.drawnAt && !(await db.membership.findUnique({ where: { familyId_userId: { familyId: family.id, userId: user.id } } })))
    return { error: "Le tirage de cette famille a déjà eu lieu." };
  await db.membership.upsert({
    where: { familyId_userId: { familyId: family.id, userId: user.id } },
    create: { familyId: family.id, userId: user.id },
    update: {},
  });
  redirect(`/familles/${family.id}/profil`);
}

export async function saveProfile(familyId: string, _: FormState, fd: FormData): Promise<FormState> {
  const { family, me, user } = await requireMember(familyId);
  if (family.drawnAt) return { error: "Le tirage a eu lieu : ton profil est figé." };
  const valid = new Set((await getInterests()).map((i) => i.key).concat(me.interests));
  const interests = fd.getAll("interests").map(String).filter((k) => valid.has(k)).slice(0, 12);
  const memberIds = new Set(family.members.map((m) => m.userId));
  const excl = [...new Set(fd.getAll("exclude").map(String))].filter((id) => memberIds.has(id) && id !== user.id);
  if (excl.length >= family.members.length - 1 && family.members.length > 1)
    return { error: "Tu ne peux pas exclure tout le monde !" };
  await db.$transaction([
    db.membership.update({ where: { id: me.id }, data: { interests, profileDone: interests.length > 0 } }),
    db.exclusion.deleteMany({ where: { familyId, fromUserId: user.id } }),
    db.exclusion.createMany({ data: excl.map((toUserId) => ({ familyId, fromUserId: user.id, toUserId })) }),
  ]);
  revalidatePath(`/familles/${familyId}`);
  return { ok: "Profil enregistré. Tu peux le modifier jusqu’au tirage." };
}

export async function runDraw(familyId: string, _: FormState): Promise<FormState> {
  const { family, isFamilyAdmin } = await requireMember(familyId);
  if (!isFamilyAdmin) return { error: "Seul l’admin peut lancer le tirage." };
  if (family.drawnAt) return { error: "Le tirage a déjà été fait." };
  const members = family.members.map((m) => ({ id: m.userId, name: m.user.name }));
  const exclusions = await db.exclusion.findMany({ where: { familyId } });
  const ex = new Map<string, Set<string>>();
  for (const e of exclusions) (ex.get(e.fromUserId) ?? ex.set(e.fromUserId, new Set()).get(e.fromUserId)!).add(e.toUserId);
  const pc = precheck(members, ex);
  if (pc.tooFew) return { error: "Il faut au moins 3 membres pour un tirage." };
  if (!pc.ok) return { error: "Exclusions incompatibles : " + pc.problems.map((p) => p.kind === "nobody-gives" ? `personne ne peut offrir à ${p.member.name}` : `${p.member.name} a exclu tout le monde`).join(", ") + "." };
  const result = draw(members, ex);
  if (!result) return { error: "Impossible de trouver un tirage qui respecte toutes les exclusions. Demande à quelqu’un d’en retirer une." };
  await db.$transaction(async (tx) => {
    const f = await tx.family.updateMany({ where: { id: familyId, drawnAt: null }, data: { drawnAt: new Date() } });
    if (f.count !== 1) throw new Error("déjà tiré");
    await tx.assignment.createMany({ data: [...result].map(([santaId, recipientId]) => ({ familyId, santaId, recipientId })) });
  });
  const emails = await db.user.findMany({ where: { id: { in: members.map((m) => m.id) } }, select: { email: true } });
  sendDrawDone(family, emails.map((u) => u.email)).catch((e) => console.error("[mail]", e));
  revalidatePath(`/familles/${familyId}`);
  return { ok: "Tirage effectué ! Chacun a maintenant un destinataire secret." };
}

export async function deleteFamily(familyId: string) {
  const user = await requireUser();
  const family = await db.family.findUnique({ where: { id: familyId } });
  if (family && (family.adminId === user.id || user.isAdmin)) await db.family.delete({ where: { id: familyId } });
  revalidatePath("/admin");
  redirect(user.isAdmin && family?.adminId !== user.id ? "/admin" : "/familles");
}

export async function leaveFamily(familyId: string) {
  const { family, me, isFamilyAdmin } = await requireMember(familyId);
  if (family.drawnAt || isFamilyAdmin) redirect(`/familles/${familyId}`);
  await db.$transaction([
    db.exclusion.deleteMany({ where: { familyId, OR: [{ fromUserId: me.userId }, { toUserId: me.userId }] } }),
    db.riddle.deleteMany({ where: { familyId, authorId: me.userId } }),
    db.membership.delete({ where: { id: me.id } }),
  ]);
  redirect("/familles");
}

/**
 * Reconduit la famille pour l'année suivante : mêmes membres, mêmes goûts et mêmes refus,
 * date + 1 an, nouveau code d'invitation. Tirage et énigmes repartent de zéro.
 * Réservé à l'admin de la famille ou à l'admin du site.
 */
export async function renewFamily(familyId: string) {
  const user = await requireUser();
  const f = await db.family.findUnique({ where: { id: familyId }, include: { members: true, exclusions: true } });
  if (!f || (f.adminId !== user.id && !user.isAdmin)) redirect("/familles");
  const already = await db.family.findFirst({ where: { previousId: f.id } });
  if (already) redirect(user.isAdmin && f.adminId !== user.id ? "/admin?renewed=" + already.id : `/familles/${already.id}`);
  const next = new Date(f.eventDate);
  do next.setFullYear(next.getFullYear() + 1); while (next.getTime() < Date.now());
  const year = next.getFullYear();
  const prevYear = f.eventDate.getFullYear();
  const name = f.name.includes(String(prevYear)) ? f.name.replace(String(prevYear), String(year)) : f.name;
  const nf = await db.family.create({
    data: {
      name, eventDate: next, budget: f.budget, inviteCode: code(), adminId: f.adminId, previousId: f.id,
      members: { create: f.members.map((m) => ({ userId: m.userId, interests: m.interests, profileDone: m.profileDone })) },
      exclusions: { create: f.exclusions.map((e) => ({ fromUserId: e.fromUserId, toUserId: e.toUserId })) },
    },
  });
  revalidatePath("/admin");
  revalidatePath("/familles");
  redirect(user.isAdmin && f.adminId !== user.id ? "/admin?renewed=" + nf.id : `/familles/${nf.id}?renewed=1`);
}
