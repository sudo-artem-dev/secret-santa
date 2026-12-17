import "server-only";
import { db } from "./db";
import { INTERESTS } from "./interests";

/** Liste des centres d'intérêt en base (créée à partir de la liste par défaut au premier appel). */
export async function getInterests(opts: { includeHidden?: boolean } = {}) {
  if ((await db.interest.count()) === 0) {
    await db.interest.createMany({ data: INTERESTS.map((i, n) => ({ key: i.key, label: i.label, order: n })), skipDuplicates: true });
  }
  return db.interest.findMany({
    where: opts.includeHidden ? {} : { hidden: false },
    orderBy: [{ order: "asc" }, { createdAt: "asc" }],
  });
}

/** Libellés de toutes les clés (y compris masquées), pour afficher les goûts déjà choisis. */
export async function interestLabels() {
  const all = await getInterests({ includeHidden: true });
  return Object.fromEntries(all.map((i) => [i.key, i.label])) as Record<string, string>;
}
