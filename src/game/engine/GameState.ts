"use client";
import { useSyncExternalStore } from "react";

/** État global du jeu (monde + joueur + interface), sans dépendance externe. */
export type Interaction =
  | { kind: "ui"; title: string; url: string; needsFamily?: boolean }
  | { kind: "dialog"; title: string; lines: string[] }
  | { kind: "info"; title: string; text: string }
  /** Objet du décor qui s'allume / s'éteint (sapin, lampadaires, radio…) */
  | { kind: "toggle"; key: string; on: string; off: string }
  /** Petite action immédiate avec un message (siffler le train, caresser le renne…) */
  | { kind: "fx"; key: string; toast: string };

export type Interactable = {
  id: string;
  label: string; // ex. « Ouvrir le registre »
  labelOn?: string; // libellé quand l'objet (toggle) est allumé
  position: [number, number, number];
  radius: number;
  action: Interaction;
};

export type Quality = "basse" | "haute";

export type GameStateData = {
  loaded: boolean;
  started: boolean; // le joueur a cliqué « Entrer »
  paused: boolean;
  locked: boolean; // pointer lock actif
  panel: Interaction | null; // interface ouverte (déplacements suspendus)
  focus: Interactable | null; // objet interactif à portée
  zone: string | null; // bâtiment dans lequel se trouve le joueur
  toast: { text: string; k: number } | null;
  toggles: Record<string, boolean>;
  muted: boolean;
  quality: Quality;
};

type Listener = () => void;

/** Développement : ?shot=…,sapin+radio allume des objets dès le départ (captures automatisées) */
function devToggles(): Record<string, boolean> {
  if (process.env.NODE_ENV === "production" || typeof location === "undefined") return {};
  const tg = new URLSearchParams(location.search).get("shot")?.split(",")[4] ?? "";
  return Object.fromEntries(tg.split(/[+ ]/).filter(Boolean).map((k) => [k, true]));
}

class Store {
  private state: GameStateData = {
    loaded: false, started: false, paused: false, locked: false, panel: null, focus: null, zone: null,
    toast: null, toggles: devToggles(), muted: false, quality: "haute",
  };
  private listeners = new Set<Listener>();
  get = () => this.state;
  set = (patch: Partial<GameStateData>) => {
    let changed = false;
    for (const k in patch) if ((this.state as Record<string, unknown>)[k] !== (patch as Record<string, unknown>)[k]) changed = true;
    if (!changed) return;
    this.state = { ...this.state, ...patch };
    this.listeners.forEach((l) => l());
  };
  subscribe = (l: Listener) => { this.listeners.add(l); return () => this.listeners.delete(l); };
  toggle(key: string) {
    const v = !this.state.toggles[key];
    this.set({ toggles: { ...this.state.toggles, [key]: v } });
    return v;
  }
  toast(text: string) { this.set({ toast: { text, k: Date.now() } }); }
  /** Les déplacements sont-ils autorisés ? */
  get canMove() { const s = this.state; return s.started && !s.paused && !s.panel; }
}

export const gameState = new Store();

export function useGameState<T>(selector: (s: GameStateData) => T): T {
  return useSyncExternalStore(gameState.subscribe, () => selector(gameState.get()), () => selector(gameState.get()));
}
