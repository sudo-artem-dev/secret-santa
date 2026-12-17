import type { Quality } from "./GameState";

/** Réglages de rendu selon la qualité (choisie automatiquement, modifiable dans le menu pause) */
export const QUALITY: Record<Quality, { dpr: [number, number]; shadows: boolean; snow: number; forest: number }> = {
  basse: { dpr: [0.75, 1], shadows: false, snow: 250, forest: 30 },
  haute: { dpr: [1, 1.75], shadows: true, snow: 900, forest: 60 },
};

export function detectQuality(): Quality {
  if (typeof window === "undefined") return "haute";
  const mobile = matchMedia("(pointer: coarse)").matches;
  const cores = navigator.hardwareConcurrency ?? 4;
  const saved = localStorage.getItem("sss:quality");
  if (saved === "basse" || saved === "haute") return saved;
  return mobile || cores <= 4 ? "basse" : "haute";
}
