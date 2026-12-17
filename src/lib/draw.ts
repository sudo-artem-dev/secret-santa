/** Algorithme de tirage — pur, testable. */
export type DrawMember = { id: string; name: string };

function shuffle<T>(a: T[]): T[] {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}

/** excluded: Map<fromId, Set<toId>> */
export function precheck(members: DrawMember[], excluded: Map<string, Set<string>>) {
  const problems: { kind: "nobody-gives" | "gives-nobody"; member: DrawMember; blockers: DrawMember[] }[] = [];
  if (members.length < 3) return { ok: false, tooFew: true, problems };
  for (const m of members) {
    const givers = members.filter((g) => g.id !== m.id && !excluded.get(g.id)?.has(m.id));
    if (givers.length === 0)
      problems.push({ kind: "nobody-gives", member: m, blockers: members.filter((g) => g.id !== m.id) });
    const receivers = members.filter((r) => r.id !== m.id && !excluded.get(m.id)?.has(r.id));
    if (receivers.length === 0) problems.push({ kind: "gives-nobody", member: m, blockers: [] });
  }
  return { ok: problems.length === 0, tooFew: false, problems };
}

/** Backtracking sur ordre mélangé. Renvoie Map<santaId, recipientId> ou null si impossible. */
export function draw(members: DrawMember[], excluded: Map<string, Set<string>>): Map<string, string> | null {
  const ids = members.map((m) => m.id);
  // heuristique : on place d'abord les pères Noël les plus contraints, à égalité ordre aléatoire
  const options = new Map(ids.map((s) => [s, ids.filter((r) => r !== s && !excluded.get(s)?.has(r))]));
  const santas = shuffle(ids).sort((a, b) => options.get(a)!.length - options.get(b)!.length);
  const taken = new Set<string>();
  const result = new Map<string, string>();
  let steps = 0;

  function bt(i: number): boolean {
    if (++steps > 200000) return false;
    if (i === santas.length) return true;
    const s = santas[i];
    for (const r of shuffle(options.get(s)!)) {
      if (taken.has(r)) continue;
      taken.add(r);
      result.set(s, r);
      if (bt(i + 1)) return true;
      taken.delete(r);
      result.delete(s);
    }
    return false;
  }
  return bt(0) ? result : null;
}
