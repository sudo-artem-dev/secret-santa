import type { Interactable } from "./GameState";
import { gameState } from "./GameState";
import { playerPose } from "./CameraController";

/**
 * Objets interactifs : à chaque image, on cherche l'objet le plus proche, à portée et face au joueur.
 * Le focus n'est publié dans l'état (et donc l'interface) que lorsqu'il change.
 */
class InteractionManager {
  items: Interactable[] = [];
  setItems(items: Interactable[]) { this.items = items; }

  update() {
    let best: Interactable | null = null, bestScore = Infinity;
    const fx = -Math.sin(playerPose.yaw), fz = -Math.cos(playerPose.yaw);
    for (const it of this.items) {
      const dx = it.position[0] - playerPose.x, dz = it.position[2] - playerPose.z;
      const d = Math.hypot(dx, dz);
      if (d > it.radius) continue;
      const facing = d < 0.8 ? 1 : (dx * fx + dz * fz) / d;
      if (facing < 0.35) continue;
      const score = d * (2 - facing);
      if (score < bestScore) { bestScore = score; best = it; }
    }
    if (gameState.get().focus?.id !== best?.id) gameState.set({ focus: best });
  }

  /** Touche E (ou bouton tactile) */
  trigger() {
    const s = gameState.get();
    if (!s.focus || s.panel || s.paused || !s.started) return false;
    gameState.set({ panel: s.focus.action });
    return true;
  }
}

export const interactions = new InteractionManager();
