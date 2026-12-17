/* Vérifie l'algorithme de tirage : npm run test:draw */
import { draw, precheck } from "../src/lib/draw";
import { normalize } from "../src/lib/riddle-core";
import assert from "node:assert";

const M = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `u${i}`, name: `U${i}` }));
const ex = (pairs: [number, number][]) => { const m = new Map<string, Set<string>>(); for (const [a, b] of pairs) (m.get(`u${a}`) ?? m.set(`u${a}`, new Set()).get(`u${a}`)!).add(`u${b}`); return m; };

for (let t = 0; t < 2000; t++) {
  const n = 3 + (t % 10);
  const pairs: [number, number][] = [];
  for (let k = 0; k < n; k++) if (Math.random() < 0.5) pairs.push([k, (k + 1 + Math.floor(Math.random() * (n - 1))) % n]);
  const e = ex(pairs);
  const r = draw(M(n), e);
  if (!r) continue;
  assert.equal(r.size, n);
  assert.equal(new Set(r.values()).size, n, "chacun reçoit une fois");
  for (const [s, rc] of r) { assert.notEqual(s, rc, "pas soi-même"); assert.ok(!e.get(s)?.has(rc), "refus respecté"); }
}
// Le cousin que tout le monde exclut
const all = ex([[1, 0], [2, 0], [3, 0]]);
assert.equal(precheck(M(4), all).ok, false);
assert.equal(draw(M(4), all), null);
// Cas impossible non détecté par la pré-vérif (Hall) → null
assert.equal(draw(M(3), ex([[0, 1], [1, 0]])), null);
assert.equal(normalize("  Nuit de Noël ! "), "nuitdenoel");
console.log("✔ tirage : 2000 tirages aléatoires valides, blocages détectés, normalisation OK");
