/**
 * Collisions sur le plan XZ : le joueur est un cercle, les obstacles des boîtes alignées (AABB)
 * ou des cercles (arbres, personnages). Tableaux réutilisés, aucune allocation par image.
 */
export type Box = { minX: number; maxX: number; minZ: number; maxZ: number };
export type Circle = { x: number; z: number; r: number };

class CollisionManager {
  boxes: Box[] = [];
  circles: Circle[] = [];
  bounds = 38; // rayon du monde

  reset() { this.boxes = []; this.circles = []; }
  addBox(b: Box) { this.boxes.push(b); }
  addCircle(c: Circle) { this.circles.push(c); }

  /** Repousse la position (modifiée en place) hors des obstacles */
  resolve(p: { x: number; z: number }, r: number) {
    for (let it = 0; it < 2; it++) {
      for (const b of this.boxes) {
        const cx = Math.max(b.minX, Math.min(p.x, b.maxX)), cz = Math.max(b.minZ, Math.min(p.z, b.maxZ));
        let dx = p.x - cx, dz = p.z - cz;
        const d2 = dx * dx + dz * dz;
        if (d2 >= r * r) continue;
        if (d2 > 1e-8) { const d = Math.sqrt(d2); p.x = cx + (dx / d) * r; p.z = cz + (dz / d) * r; }
        else {
          const m = Math.min(p.x - b.minX, b.maxX - p.x, p.z - b.minZ, b.maxZ - p.z);
          if (m === p.x - b.minX) p.x = b.minX - r; else if (m === b.maxX - p.x) p.x = b.maxX + r;
          else if (m === p.z - b.minZ) p.z = b.minZ - r; else p.z = b.maxZ + r;
          dx = dz = 0;
        }
      }
      for (const c of this.circles) {
        const dx = p.x - c.x, dz = p.z - c.z, rr = r + c.r, d2 = dx * dx + dz * dz;
        if (d2 < rr * rr && d2 > 1e-8) { const d = Math.sqrt(d2); p.x = c.x + (dx / d) * rr; p.z = c.z + (dz / d) * rr; }
      }
      const d = Math.hypot(p.x, p.z);
      if (d > this.bounds) { p.x *= this.bounds / d; p.z *= this.bounds / d; }
    }
  }
}

export const collisions = new CollisionManager();
