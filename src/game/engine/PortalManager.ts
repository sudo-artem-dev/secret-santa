import { gameState } from "./GameState";
import { playerPose } from "./CameraController";

/**
 * Zones du village : quand le joueur franchit le seuil d'un bâtiment, l'interface affiche
 * une transition (fondu + nom du lieu) et la scène adapte l'ambiance (neige masquée à l'intérieur).
 */
export type Zone = { id: string; name: string; sub: string; minX: number; maxX: number; minZ: number; maxZ: number };

class PortalManager {
  zones: Zone[] = [];
  setZones(z: Zone[]) { this.zones = z; }
  update() {
    const { x, z } = playerPose;
    const zone = this.zones.find((q) => x > q.minX && x < q.maxX && z > q.minZ && z < q.maxZ) ?? null;
    if (gameState.get().zone !== (zone?.id ?? null)) gameState.set({ zone: zone?.id ?? null });
  }
  byId(id: string | null) { return this.zones.find((z) => z.id === id) ?? null; }
}

export const portals = new PortalManager();
