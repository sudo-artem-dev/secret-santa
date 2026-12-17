import { createHmac, timingSafeEqual } from "crypto";

/** minuscule, sans accents, sans espaces ni ponctuation */
export function normalize(s: string) {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

const key = () => process.env.JWT_SECRET || "dev-secret-change-me-dev-secret-change-me";

export function hashSolution(familyId: string, authorId: string, answer: string) {
  return createHmac("sha256", key()).update(`${familyId}:${authorId}:${normalize(answer)}`).digest("hex");
}

export function checkSolution(familyId: string, authorId: string, answer: string, hash: string) {
  const a = Buffer.from(hashSolution(familyId, authorId, answer), "hex");
  const b = Buffer.from(hash, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}

export function caesar(text: string, shift: number) {
  return text.replace(/[a-z]/gi, (c) => {
    const base = c <= "Z" ? 65 : 97;
    return String.fromCharCode(((c.charCodeAt(0) - base + shift + 26 * 10) % 26) + base);
  });
}

export function shuffleLetters(word: string) {
  const letters = normalize(word).toUpperCase().split("");
  for (let tries = 0; tries < 20; tries++) {
    for (let i = letters.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [letters[i], letters[j]] = [letters[j], letters[i]];
    }
    if (letters.join("") !== normalize(word).toUpperCase() || letters.length < 2) break;
  }
  return letters.join(" ");
}

export const MAX_TRIES = 6;
export const HINT1_AFTER = 2;
export const HINT2_AFTER = 4;
/** Révélation automatique au père Noël à J-3 si non résolue */
export const AUTO_REVEAL_DAYS = 3;

export function isRevealed(r: { solvedAt: Date | null; failedTries: number } | null, eventDate: Date) {
  if (!r) return Date.now() >= eventDate.getTime() - AUTO_REVEAL_DAYS * 86400000;
  return (
    !!r.solvedAt ||
    r.failedTries >= MAX_TRIES ||
    Date.now() >= eventDate.getTime() - AUTO_REVEAL_DAYS * 86400000
  );
}

export const RIDDLE_TYPES = {
  QUESTION: { label: "Question libre", glyph: "?", sub: "Une devinette, une réponse" },
  QCM: { label: "QCM", glyph: "A/B", sub: "Plusieurs propositions" },
  ANAGRAM: { label: "Anagramme", glyph: "Ab", sub: "Lettres mélangées" },
  CAESAR: { label: "Code César", glyph: "+3", sub: "Lettres décalées" },
  EMOJI: { label: "Rébus emoji", glyph: "Aa", sub: "Des emojis à déchiffrer" },
  PADLOCK: { label: "Cadenas", glyph: "0000", sub: "Un code à 4 chiffres" },
} as const;
export type RiddleTypeKey = keyof typeof RIDDLE_TYPES;
