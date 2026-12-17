"use client";
import { useActionState, useState } from "react";
import Link from "next/link";
import { createFamily } from "@/app/actions/family";
import { Toast } from "@/components/Toast";
import { Submit } from "@/components/Submit";

const BUDGETS = [
  { v: 5, label: "5 €", sub: "Petite attention" },
  { v: 10, label: "10 €", sub: "Le classique" },
  { v: 20, label: "20 €", sub: "Beau cadeau" },
  { v: 30, label: "30 €", sub: "On se fait plaisir" },
];

export default function CreateForm() {
  const [state, action] = useActionState(createFamily, undefined);
  const [name, setName] = useState("");
  const [budget, setBudget] = useState(20);
  const [date, setDate] = useState(`${new Date().getFullYear()}-12-24`);
  const [time, setTime] = useState("19:00");
  const [emails, setEmails] = useState("");
  const count = emails.split(/[\s,;]+/).filter((e) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)).length;
  const dateLabel = date ? new Date(`${date}T${time || "19:00"}`).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" }) : "";

  return (
    <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]">
      <form action={action} className="card flex flex-col gap-8 p-6 sm:p-8">
        <section className="flex flex-col gap-4">
          <h2 className="sec"><span className="num">1</span>L’événement</h2>
          <div>
            <label className="lbl" htmlFor="name">Nom de la famille</label>
            <input className="field" id="name" name="name" required maxLength={60} value={name} onChange={(e) => setName(e.target.value)} placeholder="Famille Martin" />
            <p className="hint">Visible par tous les membres invités.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="lbl" htmlFor="date">Date de l’échange</label><input className="field" id="date" name="date" type="date" required value={date} onChange={(e) => setDate(e.target.value)} /></div>
            <div><label className="lbl" htmlFor="time">Heure</label><input className="field" id="time" name="time" type="time" value={time} onChange={(e) => setTime(e.target.value)} /></div>
          </div>
        </section>
        <section className="flex flex-col gap-4">
          <h2 className="sec"><span className="num">2</span>Le budget par cadeau</h2>
          <input type="hidden" name="budget" value={budget} />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {BUDGETS.map((b) => (
              <button type="button" key={b.v} className={`budget ${budget === b.v ? "on" : ""}`} aria-pressed={budget === b.v} onClick={() => setBudget(b.v)}>
                <b style={{ fontSize: 20 }}>{b.label}</b><span style={{ fontSize: 13, color: "#5B6474" }}>{b.sub}</span>
              </button>
            ))}
          </div>
          <p className="hint">Les idées cadeaux proposées à la révélation suivront ce budget.</p>
        </section>
        <section className="flex flex-col gap-4">
          <h2 className="sec"><span className="num">3</span>Les invitations</h2>
          <div>
            <label className="lbl" htmlFor="emails">Inviter par e-mail (facultatif)</label>
            <textarea className="field" id="emails" name="emails" rows={3} value={emails} onChange={(e) => setEmails(e.target.value)} placeholder="jean@exemple.fr, alice@exemple.fr" />
            <p className="hint">Chaque invité reçoit un e-mail avec le lien. {count > 0 && `${count} adresse${count > 1 ? "s" : ""} valide${count > 1 ? "s" : ""}.`} Un lien d’invitation à partager sera aussi créé.</p>
          </div>
        </section>
        <Toast state={state} />
        <div className="flex flex-wrap gap-3">
          <Submit>Créer la famille{count ? " et envoyer" : ""}</Submit>
          <Link className="btn btn-g" href="/familles">Annuler</Link>
        </div>
      </form>
      <aside className="h-fit rounded-2xl p-6" style={{ background: "#0B1D3A", color: "#FFF8E7" }}>
        <p style={{ fontSize: 13, letterSpacing: 1.2, textTransform: "uppercase", color: "#D4A017", fontWeight: 600 }}>Aperçu de l’invitation</p>
        <div className="kraft relative mt-4 rounded-xl p-5" style={{ color: "#2B1D0E" }}>
          <span className="absolute inset-y-0 right-10 w-3" style={{ background: "#B3122E" }} />
          <p style={{ fontSize: 14 }}>Tu es invité·e dans</p>
          <p className="hand" style={{ fontSize: 34, lineHeight: 1.1 }}>{name || "Ta famille"}</p>
          <p className="mt-3" style={{ fontSize: 14 }}>Échange le {dateLabel} à {time.replace(":00", " h").replace(":", " h ")}<br />Budget : {budget} € par cadeau</p>
        </div>
        <p className="mt-4" style={{ fontSize: 14, color: "#C9D3E3", lineHeight: 1.55 }}>Les invités créent leur profil, puis tu lances le tirage. Personne, pas même toi, ne voit qui offre à qui.</p>
      </aside>
    </div>
  );
}
