"use client";
import { useSyncExternalStore } from "react";

/** État global du jeu (monde + joueur + interface), sans dépendance externe. */
export type Interaction =
  | { kind: "ui"; title: string; url: string; needsFamily?: boolean }
  | { kind: "dialog"; title: string; lines: string[] }
  | { kind: "info"; title: string; text: string };

export type Interactable = {
  id: string;
  label: string; // ex. « Ouvrir le registre »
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
  toast: string | null;
  muted: boolean;
  quality: Quality;
};

type Listener = () => void;

class Store {
  private state: GameStateData = {
    loaded: false, started: false, paused: false, locked: false, panel: null, focus: null, zone: null,
    toast: null, muted: false, quality: "haute",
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
  /** Les déplacements sont-ils autorisés ? */
  get canMove() { const s = this.state; return s.started && !s.paused && !s.panel; }
}

export const gameState = new Store();

export function useGameState<T>(selector: (s: GameStateData) => T): T {
  return useSyncExternalStore(gameState.subscribe, () => selector(gameState.get()), () => selector(gameState.get()));
}
