"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireMember } from "@/lib/auth";
import { caesar, checkSolution, hashSolution, normalize, shuffleLetters, MAX_TRIES, HINT1_AFTER, HINT2_AFTER } from "@/lib/riddle";
import type { FormState } from "./auth";
import { sendUnlocked } from "@/lib/mail";

const Base = z.object({
  type: z.enum(["QUESTION", "QCM", "ANAGRAM", "CAESAR", "EMOJI", "PADLOCK"]),
  question: z.string().trim().max(400).default(""),
  answer: z.string().trim().max(80).default(""),
  hint1: z.string().trim().max(200).optional(),
  hint2: z.string().trim().max(200).optional(),
  shift: z.coerce.number().int().min(1).max(25).default(3),
});

export async function saveRiddle(familyId: string, _: FormState, fd: FormData): Promise<FormState> {
  const { user } = await requireMember(familyId);
  const p = Base.safeParse({
    type: fd.get("type"), question: fd.get("question") ?? "", answer: fd.get("answer") ?? "",
    hint1: fd.get("hint1") || undefined, hint2: fd.get("hint2") || undefined, shift: fd.get("shift") || 3,
  });
  if (!p.success) return { error: p.error.issues[0].message };
  const { type, question, hint1, hint2, shift } = p.data;
  let { answer } = p.data;
  let prompt = question;
  let options: string[] = [];

  const existing = await db.riddle.findUnique({ where: { familyId_authorId: { familyId, authorId: user.id } } });
  if (existing?.solvedAt) return { error: "Ton énigme a déjà été résolue : elle ne peut plus changer." };

  switch (type) {
    case "QUESTION":
    case "EMOJI":
      if (!question) return { error: type === "EMOJI" ? "Écris ton rébus en emojis." : "Écris l’énoncé de ta devinette." };
      break;
    case "QCM": {
      options = fd.getAll("option").map((o) => String(o).trim()).filter(Boolean).slice(0, 6);
      const correct = Number(fd.get("correct"));
      if (!question) return { error: "Écris la question du QCM." };
      if (options.length < 2) return { error: "Il faut au moins 2 propositions." };
      if (!(correct >= 0 && correct < options.length)) return { error: "Coche la bonne réponse." };
      if (new Set(options.map(normalize)).size !== options.length) return { error: "Les propositions doivent être différentes." };
      answer = options[correct];
      break;
    }
    case "ANAGRAM":
      if (normalize(answer).length < 3) return { error: "Le mot à deviner doit faire au moins 3 lettres." };
      prompt = `${question || "Remets ces lettres dans l’ordre."}\n${shuffleLetters(answer)}`;
      break;
    case "CAESAR":
      if (!normalize(answer)) return { error: "Écris le message à chiffrer." };
      prompt = `${question || `Décale chaque lettre de ${shift} rang${shift > 1 ? "s" : ""} en arrière.`}\n${caesar(answer.toUpperCase(), shift)}`;
      break;
    case "PADLOCK":
      if (!/^\d{4}$/.test(answer)) return { error: "Le code du cadenas doit faire exactement 4 chiffres." };
      if (!question) return { error: "Écris l’indice qui mène au code." };
      break;
  }
  if (!normalize(answer)) return { error: "Indique la réponse attendue." };

  const data = { type, prompt, options, solutionHash: hashSolution(familyId, user.id, answer), hint1: hint1 || null, hint2: hint2 || null, failedTries: 0 };
  await db.riddle.upsert({
    where: { familyId_authorId: { familyId, authorId: user.id } },
    create: { familyId, authorId: user.id, ...data },
    update: data,
  });
  revalidatePath(`/familles/${familyId}`);
  return { ok: "Énigme déposée à la poste." };
}

export type AnswerState = { error?: string; solved?: boolean; locked?: boolean; tries?: number; hints?: string[]; shake?: number } | undefined;

export async function submitAnswer(familyId: string, prev: AnswerState, fd: FormData): Promise<AnswerState> {
  const { user, family } = await requireMember(familyId);
  if (!family.drawnAt) return { error: "Le tirage n’a pas encore eu lieu." };
  const a = await db.assignment.findUnique({ where: { familyId_recipientId: { familyId, recipientId: user.id } } });
  if (!a) return { error: "Aucune énigme pour toi." };
  const r = await db.riddle.findUnique({ where: { familyId_authorId: { familyId, authorId: a.santaId } } });
  if (!r) return { error: "Ton père Noël n’a pas encore écrit son énigme." };
  if (r.solvedAt) return { solved: true, tries: r.failedTries + 1 };
  if (r.failedTries >= MAX_TRIES) return { locked: true, tries: r.failedTries };
  const answer = String(fd.get("answer") || "");
  if (!normalize(answer)) return { error: "Écris une réponse.", tries: r.failedTries, hints: hintsFor(r) };

  if (checkSolution(familyId, a.santaId, answer, r.solutionHash)) {
    await db.riddle.update({ where: { id: r.id }, data: { solvedAt: new Date() } });
    const santa = await db.user.findUnique({ where: { id: a.santaId }, select: { email: true } });
    if (santa) sendUnlocked(family, santa.email).catch((e) => console.error("[mail]", e));
    revalidatePath(`/familles/${familyId}`);
    return { solved: true, tries: r.failedTries + 1 };
  }
  const upd = await db.riddle.update({ where: { id: r.id }, data: { failedTries: { increment: 1 } } });
  const left = MAX_TRIES - upd.failedTries;
  if (left <= 0) return { locked: true, tries: upd.failedTries };
  return { error: `Ce n’est pas ça… Il te reste ${left} essai${left > 1 ? "s" : ""}.`, tries: upd.failedTries, hints: hintsFor(upd), shake: (prev?.shake ?? 0) + 1 };
}

function hintsFor(r: { failedTries: number; hint1: string | null; hint2: string | null }) {
  const h: string[] = [];
  if (r.failedTries >= HINT1_AFTER && r.hint1) h.push(r.hint1);
  if (r.failedTries >= HINT2_AFTER && r.hint2) h.push(r.hint2);
  return h;
}
