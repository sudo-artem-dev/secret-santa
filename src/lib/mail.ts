import "server-only";
import nodemailer from "nodemailer";
import { fmtDate } from "./format";

/** Envoie les invitations si SMTP_HOST est configuré ; sinon log en console (dev). */
export async function sendInvites(family: { name: string; inviteCode: string; eventDate: Date; budget: number }, from: string, emails: string[]) {
  const url = `${process.env.APP_URL || "http://localhost:3000"}/rejoindre/${family.inviteCode}`;
  const subject = `🎅 ${from} t’invite dans « ${family.name} » sur Super Secret Santa`;
  const text = `${from} t’invite à rejoindre la famille « ${family.name} ».\nÉchange : ${fmtDate(family.eventDate)} · Budget ${family.budget} €\n\nRejoins-la ici : ${url}\n\nJoyeux Noël !`;
  if (!process.env.SMTP_HOST) {
    console.log(`[mail] (SMTP non configuré) ${emails.join(", ")} — ${subject}\n${url}`);
    return false;
  }
  const t = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
  });
  await Promise.all(emails.map((to) => t.sendMail({ from: process.env.SMTP_FROM || "Super Secret Santa <noreply@santa.local>", to, subject, text })));
  return true;
}
