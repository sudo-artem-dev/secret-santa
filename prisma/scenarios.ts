/*
 * Familles de TEST pour la démo des cas d'erreur et des cas limites.
 * Usage : npx tsx prisma/scenarios.ts [email du présentateur]   (par défaut artemtatkov32@gmail.com)
 * Rejouable : supprime d'abord les familles « Test · … » et « Famille Artem » du présentateur.
 * Les tirages sont FIXÉS (pas aléatoires) pour que chaque cas soit reproductible.
 */
import { PrismaClient, RiddleType } from "@prisma/client";
import bcrypt from "bcryptjs";
import { randomBytes } from "crypto";
import { hashSolution, shuffleLetters, caesar } from "../src/lib/riddle-core";

const db = new PrismaClient();
const PRESENTER = process.argv[2] || "artemtatkov32@gmail.com";
const DEMO = [
  { name: "Chloé", email: "chloe@demo.fr", interests: ["lecture", "cuisine", "voyage"] },
  { name: "Jean", email: "jean@demo.fr", interests: ["bricolage", "jardinage"] },
  { name: "Anne", email: "anne@demo.fr", interests: ["lecture", "the", "art"] },
  { name: "Louis", email: "louis@demo.fr", interests: ["jeuxvideo", "musique", "sport"] },
  { name: "Alain", email: "alain@demo.fr", interests: ["jardinage", "lecture"] },
];
const code = () => randomBytes(6).toString("hex").slice(0, 8).toUpperCase();
const days = (n: number) => { const d = new Date(Date.now() + n * 86400000); d.setUTCHours(18, 0, 0, 0); return d; }; // 19 h à Paris
const paris = (y: number, m: number, d: number, h: number) => new Date(Date.UTC(y, m - 1, d, h - 1));

type R = { type: RiddleType; prompt: string; answer: string; options?: string[]; hint1?: string; hint2?: string };
const prompt = (r: R) => r.type === "ANAGRAM" ? `${r.prompt}\n${shuffleLetters(r.answer)}` : r.type === "CAESAR" ? `${r.prompt}\n${caesar(r.answer.toUpperCase(), 3)}` : r.prompt;
const RIDDLES: Record<string, R> = {
  rudolph: { type: "QUESTION", prompt: "Quel est le prénom du renne au nez rouge ?", answer: "Rudolph", hint1: "R…", hint2: "Rud…" },
  sapin: { type: "ANAGRAM", prompt: "Remets ces lettres dans l’ordre : un arbre bien décoré se cache ici.", answer: "sapin", hint1: "Il a des aiguilles", hint2: "S…" },
  neuf: { type: "QCM", prompt: "Combien de rennes tirent le traîneau, Rudolph compris ?", answer: "9", options: ["8", "9", "12", "24"], hint1: "Pense à Rudolph !" },
  cadenas: { type: "PADLOCK", prompt: "Le jour de Noël, puis le mois de Noël.", answer: "2512", hint1: "JJMM", hint2: "25…" },
  cadeau: { type: "CAESAR", prompt: "Décale chaque lettre de 3 rangs en arrière.", answer: "cadeau", hint1: "On le trouve sous le sapin" },
  nuit: { type: "EMOJI", prompt: "🎅 + 🌙", answer: "nuit de noel", hint1: "Le 24 au soir", hint2: "N… de N…" },
};

async function main() {
  const me = await db.user.findUnique({ where: { email: PRESENTER } });
  if (!me) throw new Error(`Compte ${PRESENTER} introuvable : crée-le d'abord dans l'app.`);
  const hash = await bcrypt.hash("noel2026", 10);
  const u: Record<string, { id: string; interests: string[] }> = { me: { id: me.id, interests: ["tech", "jeux", "cinema"] } };
  for (const p of DEMO) {
    const x = await db.user.upsert({ where: { email: p.email }, update: {}, create: { email: p.email, name: p.name, passwordHash: hash } });
    u[p.name] = { id: x.id, interests: p.interests };
  }
  await db.family.deleteMany({ where: { adminId: me.id, OR: [{ name: { startsWith: "Test · " } }, { name: "Famille Artem" }] } });

  const fam = async (o: { name: string; date: Date; budget?: number; who: string[]; drawn?: boolean; meProfile?: boolean; excl?: [string, string][]; assign?: [string, string][]; riddles?: Record<string, { r: R; tries?: number; solved?: boolean }> }) => {
    const f = await db.family.create({
      data: {
        name: o.name, eventDate: o.date, budget: o.budget ?? 20, inviteCode: code(), adminId: me.id, drawnAt: o.drawn ? new Date() : null,
        members: { create: o.who.map((k) => ({ userId: u[k].id, interests: k === "me" && !o.meProfile ? [] : u[k].interests, profileDone: k === "me" ? !!o.meProfile : true })) },
      },
    });
    if (o.excl) await db.exclusion.createMany({ data: o.excl.map(([a, b]) => ({ familyId: f.id, fromUserId: u[a].id, toUserId: u[b].id })) });
    if (o.assign) await db.assignment.createMany({ data: o.assign.map(([s, r]) => ({ familyId: f.id, santaId: u[s].id, recipientId: u[r].id })) });
    for (const [k, v] of Object.entries(o.riddles ?? {})) {
      await db.riddle.create({ data: {
        familyId: f.id, authorId: u[k].id, type: v.r.type, prompt: prompt(v.r), options: v.r.options ?? [], solutionHash: hashSolution(f.id, u[k].id, v.r.answer),
        hint1: v.r.hint1, hint2: v.r.hint2, failedTries: v.tries ?? 0, solvedAt: v.solved ? new Date() : null,
      } });
    }
    console.log(`  ✔ ${o.name}`);
  };
  const y = new Date().getFullYear();
  const noel = paris(Date.now() > paris(y, 12, 24, 19).getTime() ? y + 1 : y, 12, 24, 19);

  // ── Parcours normal : tout le monde est prêt sauf le présentateur (profil + énigme à faire en direct, puis tirage)
  await fam({ name: "Famille Artem", date: noel, budget: 25, who: ["me", "Chloé", "Jean", "Anne", "Louis"],
    riddles: { Chloé: { r: RIDDLES.rudolph }, Jean: { r: RIDDLES.sapin }, Anne: { r: RIDDLES.neuf }, Louis: { r: RIDDLES.cadenas } } });

  // ── Cas d'erreur sur le tirage
  await fam({ name: "Test · Cousin rejeté", date: noel, who: ["me", "Chloé", "Jean", "Anne", "Alain"], meProfile: true,
    excl: [["me", "Alain"], ["Chloé", "Alain"], ["Jean", "Alain"], ["Anne", "Alain"]] });
  await fam({ name: "Test · Trop peu de membres", date: noel, who: ["me", "Jean"], meProfile: true });
  await fam({ name: "Test · Couple incompatible", date: noel, who: ["me", "Jean", "Anne"], meProfile: true,
    excl: [["Jean", "Anne"], ["Anne", "Jean"]] });

  // ── Cas limites après le tirage (tirages fixés)
  await fam({ name: "Test · Énigme pas encore écrite", date: noel, drawn: true, who: ["me", "Jean", "Anne", "Louis"], meProfile: true,
    assign: [["me", "Jean"], ["Jean", "Anne"], ["Anne", "Louis"], ["Louis", "me"]],
    riddles: { me: { r: RIDDLES.cadeau }, Jean: { r: RIDDLES.sapin }, Anne: { r: RIDDLES.neuf } } });
  await fam({ name: "Test · Énigme bloquée (6 essais)", date: noel, drawn: true, who: ["me", "Jean", "Anne"], meProfile: true,
    assign: [["me", "Anne"], ["Anne", "Jean"], ["Jean", "me"]],
    riddles: { me: { r: RIDDLES.cadeau }, Jean: { r: RIDDLES.nuit, tries: 6 }, Anne: { r: RIDDLES.neuf } } });
  await fam({ name: "Test · Échange dans 2 jours", date: days(2), drawn: true, who: ["me", "Chloé", "Louis"], meProfile: true,
    assign: [["me", "Louis"], ["Louis", "Chloé"], ["Chloé", "me"]],
    riddles: { me: { r: RIDDLES.cadeau }, Chloé: { r: RIDDLES.rudolph }, Louis: { r: RIDDLES.cadenas } } });
  await fam({ name: "Test · Famille expirée", date: days(-2), drawn: true, who: ["me", "Jean", "Anne"], meProfile: true,
    assign: [["me", "Jean"], ["Jean", "Anne"], ["Anne", "me"]] });

  console.log("✔ Familles de test prêtes (mot de passe des comptes de démo : noel2026)");
}
main().finally(() => db.$disconnect());
