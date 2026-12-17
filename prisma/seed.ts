/* Données de démo : npm run seed  (mot de passe pour tous : noel2026) */
import { PrismaClient, RiddleType } from "@prisma/client";
import bcrypt from "bcryptjs";
import { hashSolution, shuffleLetters, caesar } from "../src/lib/riddle-core";
import { draw } from "../src/lib/draw";

const db = new PrismaClient();
const PASSWORD = "noel2026";

const PEOPLE = [
  { name: "Chloé", email: "chloe@demo.fr", interests: ["lecture", "cuisine", "voyage"], admin: true },
  { name: "Jean", email: "jean@demo.fr", interests: ["bricolage", "jardinage"] },
  { name: "Anne", email: "anne@demo.fr", interests: ["lecture", "the", "art"] },
  { name: "Louis", email: "louis@demo.fr", interests: ["jeuxvideo", "musique", "sport"] },
  { name: "Inès", email: "ines@demo.fr", interests: ["mode", "beaute", "cinema"] },
  { name: "Marc", email: "marc@demo.fr", interests: ["jeux", "tech"] },
  { name: "Sophie", email: "sophie@demo.fr", interests: ["voyage", "animaux", "cuisine"] },
  { name: "Alain", email: "alain@demo.fr", interests: ["jardinage", "lecture"] },
];

type R = { type: RiddleType; prompt: string; answer: string; options?: string[]; hint1?: string; hint2?: string };
const RIDDLES: R[] = [
  { type: "ANAGRAM", prompt: "Remets ces lettres dans l’ordre : elles forment ce qui recouvre le village ce soir.", answer: "neige", hint1: "C’est blanc et froid", hint2: "Ça commence par N" },
  { type: "QCM", prompt: "Combien de rennes tirent le traîneau, Rudolph compris ?", answer: "9", options: ["8", "9", "12", "24"], hint1: "Pense à Rudolph !" },
  { type: "CAESAR", prompt: "Décale chaque lettre de 3 rangs en arrière.", answer: "cadeau", hint1: "On le trouve sous le sapin" },
  { type: "EMOJI", prompt: "🎅 + 🌙", answer: "nuit de noel", hint1: "Le 24 au soir", hint2: "N… de N…" },
  { type: "PADLOCK", prompt: "Le jour de Noël, puis le mois de Noël.", answer: "2512", hint1: "JJMM", hint2: "25…" },
  { type: "QUESTION", prompt: "Je tombe sans jamais me faire mal, et je fonds quand on m’aime trop. Qui suis-je ?", answer: "flocon", hint1: "Je suis tout petit", hint2: "Il y en a plein en hiver ❄" },
  { type: "ANAGRAM", prompt: "Un arbre bien décoré se cache ici.", answer: "sapin", hint1: "Il a des aiguilles" },
  { type: "QUESTION", prompt: "Quel est le prénom du renne au nez rouge ?", answer: "Rudolph", hint1: "R…" },
];

function promptFor(r: R) {
  if (r.type === "ANAGRAM") return `${r.prompt}\n${shuffleLetters(r.answer)}`;
  if (r.type === "CAESAR") return `${r.prompt}\n${caesar(r.answer.toUpperCase(), 3)}`;
  return r.prompt;
}

function nextDate(month: number, day: number, hour: number) {
  const y = new Date().getFullYear();
  let d = new Date(Date.UTC(y, month - 1, day, hour - 1)); // heure de Paris (hiver)
  if (d.getTime() < Date.now()) d = new Date(Date.UTC(y + 1, month - 1, day, hour - 1));
  return d;
}

async function main() {
  const demoEmails = PEOPLE.map((p) => p.email);
  await db.family.deleteMany({ where: { admin: { email: { in: demoEmails } } } });
  const hash = await bcrypt.hash(PASSWORD, 10);
  const users: { id: string; name: string }[] = [];
  for (const p of PEOPLE) {
    users.push(await db.user.upsert({ where: { email: p.email }, update: { name: p.name, passwordHash: hash, isAdmin: !!p.admin }, create: { email: p.email, name: p.name, passwordHash: hash, isAdmin: !!p.admin } }));
  }

  // 1) Famille Martin : avant le tirage, Alain exclu par tout le monde → tirage bloqué (démo pré-vérification)
  const martin = await db.family.create({
    data: { name: "Famille Martin", eventDate: nextDate(12, 24, 19), budget: 20, inviteCode: "MARTIN24", adminId: users[0].id,
      members: { create: users.map((u, i) => ({ userId: u.id, interests: PEOPLE[i].interests, profileDone: i !== 3 })) } },
  });
  const alain = users[7];
  await db.exclusion.createMany({ data: users.slice(0, 7).map((u) => ({ familyId: martin.id, fromUserId: u.id, toUserId: alain.id })) });
  await db.exclusion.create({ data: { familyId: martin.id, fromUserId: users[1].id, toUserId: users[2].id } }); // Jean n'offre pas à Anne (conjoints)
  for (let i = 0; i < 5; i++) {
    const r = RIDDLES[i];
    await db.riddle.create({ data: { familyId: martin.id, authorId: users[i].id, type: r.type, prompt: promptFor(r), options: r.options ?? [], solutionHash: hashSolution(martin.id, users[i].id, r.answer), hint1: r.hint1, hint2: r.hint2 } });
  }

  // 2) Les cousins : tirage fait, toutes les énigmes écrites, quelques-unes résolues
  const cousinsUsers = users.slice(0, 6);
  const cousins = await db.family.create({
    data: { name: "Les cousins", eventDate: nextDate(12, 31, 20), budget: 10, inviteCode: "COUSINS1", adminId: users[5].id, drawnAt: new Date(),
      members: { create: cousinsUsers.map((u, i) => ({ userId: u.id, interests: PEOPLE[i].interests, profileDone: true })) } },
  });
  const res = draw(cousinsUsers.map((u) => ({ id: u.id, name: u.name })), new Map())!;
  await db.assignment.createMany({ data: [...res].map(([santaId, recipientId]) => ({ familyId: cousins.id, santaId, recipientId })) });
  for (let i = 0; i < cousinsUsers.length; i++) {
    const r = RIDDLES[(i + 2) % RIDDLES.length];
    const santa = cousinsUsers[i];
    // les énigmes destinées à Chloé restent à résoudre pour la démo
    const recipient = res.get(santa.id)!;
    const solved = recipient !== users[0].id && i % 2 === 0;
    await db.riddle.create({ data: { familyId: cousins.id, authorId: santa.id, type: r.type, prompt: promptFor(r), options: r.options ?? [], solutionHash: hashSolution(cousins.id, santa.id, r.answer), hint1: r.hint1, hint2: r.hint2, solvedAt: solved ? new Date() : null, failedTries: solved ? 1 : 0 } });
  }
  // Pour la démo : on note la réponse de l'énigme que Chloé doit résoudre
  const chloeSanta = [...res].find(([, r]) => r === users[0].id)![0];
  const idx = cousinsUsers.findIndex((u) => u.id === chloeSanta);
  console.log(`✔ Seed OK. Comptes : ${demoEmails.join(", ")} / mot de passe : ${PASSWORD}`);
  console.log(`  Démo : dans « Les cousins », la réponse de l’énigme de Chloé est « ${RIDDLES[(idx + 2) % RIDDLES.length].answer} »`);
}

main().finally(() => db.$disconnect());
