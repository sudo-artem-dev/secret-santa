import "server-only";
import nodemailer from "nodemailer";
import { fmtDate } from "./format";

const APP = () => process.env.APP_URL || "http://localhost:3000";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/**
 * Gabarit HTML des mails aux couleurs de l'app (tables + styles en ligne : compatible Gmail, Outlook, mobile).
 * Ne JAMAIS y mettre une solution d'énigme ni un destinataire : les mails ne font qu'inviter à se connecter.
 */
function layout(o: { preheader: string; title: string; paragraphs: string[]; cta: { label: string; url: string }; facts?: [string, string][] }) {
  const facts = o.facts?.length
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:22px 0 4px;background:#FFF3DC;border-radius:12px">
        ${o.facts.map(([k, v]) => `<tr><td style="padding:10px 16px;font:600 13px Arial,sans-serif;color:#8A6A3A;width:40%">${esc(k)}</td><td style="padding:10px 16px;font:700 15px Arial,sans-serif;color:#0B1D3A">${esc(v)}</td></tr>`).join("")}
      </table>`
    : "";
  return `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(o.title)}</title></head>
<body style="margin:0;padding:0;background:#0B1D3A">
<span style="display:none!important;opacity:0;color:transparent;height:0;width:0;overflow:hidden">${esc(o.preheader)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0B1D3A;background-image:radial-gradient(#ffffff22 1px,transparent 1px);background-size:22px 22px">
<tr><td align="center" style="padding:32px 14px">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px">
    <tr><td align="center" style="padding:0 0 18px;font:700 13px Arial,sans-serif;letter-spacing:3px;color:#F5C451;text-transform:uppercase">&#10052; Super Secret Santa &#10052;</td></tr>
    <tr><td style="background:#FFF8E7;border-radius:20px;overflow:hidden;box-shadow:0 10px 30px #00000055">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
        <tr><td style="height:10px;background:repeating-linear-gradient(135deg,#C8102E 0 14px,#ffffff 14px 28px);background-color:#C8102E"></td></tr>
        <tr><td style="padding:34px 34px 10px;text-align:center">
          <div style="font-size:44px;line-height:1">&#127873;</div>
          <h1 style="margin:14px 0 0;font:700 26px Georgia,'Times New Roman',serif;color:#0B1D3A">${esc(o.title)}</h1>
        </td></tr>
        <tr><td style="padding:8px 34px 0;font:16px/1.6 Arial,sans-serif;color:#33415C">
          ${o.paragraphs.map((p) => `<p style="margin:12px 0">${p}</p>`).join("")}
          ${facts}
        </td></tr>
        <tr><td align="center" style="padding:26px 34px 34px">
          <a href="${esc(o.cta.url)}" style="display:inline-block;background:#C8102E;color:#ffffff;text-decoration:none;font:700 16px Arial,sans-serif;padding:15px 30px;border-radius:999px;box-shadow:0 4px 0 #8E0B20">${esc(o.cta.label)} &rarr;</a>
          <p style="margin:16px 0 0;font:12px Arial,sans-serif;color:#8A93A6">Le bouton ne marche pas ? Copie ce lien :<br><a href="${esc(o.cta.url)}" style="color:#1F6F4A;word-break:break-all">${esc(o.cta.url)}</a></p>
        </td></tr>
        <tr><td style="background:#1F6F4A;padding:14px;text-align:center;font:13px Arial,sans-serif;color:#E6F4EC">&#127876; Joyeux Noël de la part des lutins !</td></tr>
      </table>
    </td></tr>
    <tr><td align="center" style="padding:18px 10px 0;font:12px Arial,sans-serif;color:#8FA0C0">Tu reçois ce mail car tu participes à un échange de cadeaux sur Super Secret Santa.</td></tr>
  </table>
</td></tr></table></body></html>`;
}

async function send(to: string[], subject: string, html: string, text: string) {
  if (!to.length) return false;
  if (!process.env.SMTP_HOST) {
    console.log(`[mail] (SMTP non configuré) ${to.join(", ")} — ${subject}\n${text}`);
    return false;
  }
  const t = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
  });
  const from = process.env.SMTP_FROM || "Super Secret Santa <noreply@santa.local>";
  await Promise.all(to.map((addr) => t.sendMail({ from, to: addr, subject, html, text })));
  return true;
}

/** Invitation à rejoindre une famille. */
export async function sendInvites(family: { name: string; inviteCode: string; eventDate: Date; budget: number }, from: string, emails: string[]) {
  const url = `${APP()}/rejoindre/${family.inviteCode}`;
  const subject = `${from} t’invite dans « ${family.name} » sur Super Secret Santa`;
  const html = layout({
    preheader: `Rejoins « ${family.name} » pour l’échange de cadeaux de Noël.`,
    title: "Tu es invité·e à l’échange de cadeaux !",
    paragraphs: [
      `<strong>${esc(from)}</strong> t’invite à rejoindre la famille <strong>« ${esc(family.name)} »</strong>.`,
      "Indique tes goûts, écris une petite énigme pour ton futur destinataire… et attends le tirage au sort. Personne ne saura qui offre à qui !",
    ],
    facts: [["Échange", fmtDate(family.eventDate)], ["Budget", `${family.budget} €`]],
    cta: { label: "Rejoindre la famille", url },
  });
  const text = `${from} t’invite à rejoindre la famille « ${family.name} ».\nÉchange : ${fmtDate(family.eventDate)} · Budget ${family.budget} €\n\nRejoins-la ici : ${url}\n\nJoyeux Noël !`;
  return send(emails, subject, html, text);
}

/** Tirage effectué : chacun doit maintenant résoudre l'énigme de son père Noël. (Aucun nom dans le mail.) */
export async function sendDrawDone(family: { id: string; name: string; eventDate: Date }, emails: string[]) {
  const url = `${APP()}/familles/${family.id}/resoudre`;
  const subject = `🎲 Le tirage de « ${family.name} » a eu lieu !`;
  const html = layout({
    preheader: "Ton père Noël secret t’a laissé une énigme.",
    title: "Le tirage au sort est fait !",
    paragraphs: [
      `Chaque membre de <strong>« ${esc(family.name)} »</strong> a maintenant un père Noël secret.`,
      "Le tien t’a préparé une énigme : résous-la pour lui révéler à qui il doit offrir son cadeau. Pas de pression… mais il compte sur toi !",
    ],
    facts: [["Échange", fmtDate(family.eventDate)]],
    cta: { label: "Résoudre mon énigme", url },
  });
  return send(emails, subject, html, `Le tirage de « ${family.name} » a eu lieu ! Résous l’énigme de ton père Noël : ${url}`);
}

/** Énigme résolue : on prévient le père Noël que son destinataire est débloqué (le nom reste sur le site). */
export async function sendUnlocked(family: { id: string; name: string }, email: string) {
  const url = `${APP()}/familles/${family.id}/revelation`;
  const subject = `🔓 Ton destinataire est débloqué dans « ${family.name} »`;
  const html = layout({
    preheader: "Ton énigme a été résolue : découvre à qui tu offres.",
    title: "Ton énigme a été résolue !",
    paragraphs: [
      `Ton destinataire dans <strong>« ${esc(family.name)} »</strong> vient de percer ton énigme. Bravo à toi pour l’énigme, et à lui pour la réponse !`,
      "Son nom et ses goûts t’attendent sur le site. Chut… ça reste un secret.",
    ],
    cta: { label: "Découvrir à qui j’offre", url },
  });
  return send([email], subject, html, `Ton énigme a été résolue ! Découvre à qui tu offres : ${url}`);
}
