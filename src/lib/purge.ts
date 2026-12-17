import "server-only";
import { db } from "./db";

/** Supprime les familles dont l'événement est passé (cascade : membres, tirage, énigmes). */
export async function purgeExpiredFamilies() {
  // marge d'un jour après l'échange pour laisser les gens profiter de la révélation
  const limit = new Date(Date.now() - 24 * 3600 * 1000);
  const { count } = await db.family.deleteMany({ where: { eventDate: { lt: limit } } });
  if (count) console.log(`[purge] ${count} famille(s) expirée(s) supprimée(s)`);
  return count;
}
