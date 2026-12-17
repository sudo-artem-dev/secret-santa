export function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]!.toUpperCase()).join("");
}
const COLORS = ["#B3122E", "#0F5132", "#0B1D3A", "#6B4423", "#8E0E24", "#13294F"];
export function avatarColor(id: string) {
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return COLORS[h % COLORS.length];
}
export function countdown(date: Date) {
  const ms = date.getTime() - Date.now();
  if (ms <= 0) return "C'est le jour J !";
  const d = Math.floor(ms / 86400000);
  const h = Math.floor((ms % 86400000) / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  if (d >= 7) return `${d} j`;
  if (d >= 1) return `${d} j ${String(h).padStart(2, "0")} h`;
  return `${h} h ${String(m).padStart(2, "0")} min`;
}
const TZ = "Europe/Paris";
export function fmtDate(date: Date) {
  return new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit", timeZone: TZ })
    .format(date).replace(":00", " h").replace(/^./, (c) => c.toUpperCase());
}
export function fmtShort(date: Date) {
  const otherYear = date.getFullYear() !== new Date().getFullYear();
  return new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", ...(otherYear && { year: "numeric" }), hour: "numeric", timeZone: TZ }).format(date);
}
export const isSoon = (date: Date, days = 3) => date.getTime() - Date.now() < days * 86400000;
