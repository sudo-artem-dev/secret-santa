export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { purgeExpiredFamilies } = await import("./lib/purge");
  const run = () => purgeExpiredFamilies().catch((e) => console.error("[purge]", e));
  // "cron" interne : au démarrage puis toutes les heures
  setTimeout(run, 5000);
  setInterval(run, 60 * 60 * 1000);
}
