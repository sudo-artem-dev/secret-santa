"use client";
import { LockKeyholeOpen, LockKeyhole, Lock, Lightbulb, TreePine } from "lucide-react";
import { useActionState, useState } from "react";
import Link from "next/link";
import { submitAnswer } from "@/app/actions/riddle";

type Props = {
  familyId: string; type: string; typeLabel: string; statement: string; big: string | null; options: string[];
  initial: { tries: number; solved: boolean; locked: boolean }; maxTries: number;
  hints: { title: string; text: string | null }[];
};

export default function SolveForm({ familyId, type, typeLabel, statement, big, options, initial, maxTries, hints }: Props) {
  const [state, action, pending] = useActionState(submitAnswer.bind(null, familyId), undefined);
  const [code, setCode] = useState("");
  const tries = state?.tries ?? initial.tries;
  const solved = state?.solved ?? initial.solved;
  const locked = state?.locked ?? initial.locked;
  const unlocked = state?.hints ?? hints.map((h) => h.text).filter(Boolean);

  if (solved) return (
    <div className="pop mx-auto max-w-xl py-10 text-center" style={{ position: "relative" }}>
      <Confetti />
      <LockKeyholeOpen size={72} strokeWidth={1.5} className="mx-auto" style={{ color: "#D4A017" }} aria-hidden="true" />
      <h1 className="hand mt-2" style={{ fontSize: 60, lineHeight: 1 }}>Cadenas ouvert !</h1>
      <p className="mt-4" style={{ fontSize: 17, color: "#C9D3E3", lineHeight: 1.6 }}>
        Trouvé en {tries} essai{tries > 1 ? "s" : ""}. Ton père Noël vient d’apprendre que c’est toi qu’il gâte, et ta boule s’allume sur le grand sapin.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link className="btn btn-o" href={`/familles/${familyId}`}><TreePine className="i" aria-hidden="true" />Voir le grand sapin</Link>
        <Link className="btn btn-n" href="/">Retour au village</Link>
      </div>
    </div>
  );

  if (locked) return (
    <div className="mx-auto max-w-xl py-10 text-center">
      <LockKeyhole size={64} strokeWidth={1.5} className="mx-auto" style={{ color: "#D4A017" }} aria-hidden="true" />
      <h1 className="hand mt-2" style={{ fontSize: 52 }}>Le cadenas est resté fermé</h1>
      <p className="mt-4" style={{ color: "#C9D3E3", lineHeight: 1.6 }}>Tu as utilisé tes {maxTries} essais. Pas de panique : ton père Noël découvrira quand même à qui il offre. La réponse reste son secret !</p>
      <Link className="btn btn-o mt-8" href={`/familles/${familyId}`}>Retour à la famille</Link>
    </div>
  );

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
      <form action={action} key={state?.shake} className={`rounded-2xl p-6 sm:p-10 ${state?.shake ? "shakeA" : ""}`} style={{ background: "rgba(255,248,231,.06)", border: "1px solid rgba(255,248,231,.18)" }}>
        <span className="pill" style={{ background: "rgba(212,160,23,.18)", color: "#F1CF6A" }}>{typeLabel}</span>
        <h1 className="hand mt-4" style={{ fontSize: 44, lineHeight: 1.05 }}>L’énigme de ton père Noël mystère</h1>
        {statement && <p className="mt-4" style={{ fontSize: 18, lineHeight: 1.55, color: "#E3E9F2", whiteSpace: "pre-wrap" }}>{statement}</p>}

        {big && type === "ANAGRAM" && (
          <div className="mt-6 flex flex-wrap gap-2">{big.split(" ").filter(Boolean).map((l, i) => <span key={i} className="tile kraft">{l}</span>)}</div>
        )}
        {big && type !== "ANAGRAM" && (
          <p className="mt-6" style={{ fontSize: type === "EMOJI" ? 56 : 34, fontWeight: 700, letterSpacing: 4, color: "#F1CF6A", fontFamily: type === "EMOJI" ? undefined : "ui-monospace,Menlo,monospace", wordBreak: "break-word" }}>{big}</p>
        )}

        <div className="mt-8">
          {type === "QCM" ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {options.map((o) => (
                <button key={o} name="answer" value={o} disabled={pending} className="btn btn-n" style={{ minHeight: 56, justifyContent: "flex-start", whiteSpace: "normal", textAlign: "left" }}>{o}</button>
              ))}
            </div>
          ) : type === "PADLOCK" ? (
            <div className="flex flex-wrap items-center gap-3">
              <label htmlFor="code" className="sr-only">Code à 4 chiffres</label>
              <input id="code" name="answer" className="dg" autoFocus autoComplete="off" inputMode="numeric" maxLength={4} placeholder="0000"
                value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 4))}
                style={{ width: 220, background: "transparent", textAlign: "center", letterSpacing: 18, paddingLeft: 18 }} />
              <button className="btn btn-o" disabled={pending || code.length !== 4}>{pending ? "…" : "Ouvrir"}</button>
            </div>
          ) : (
            <div className="flex flex-wrap gap-3">
              <label htmlFor="answer" className="sr-only">Ta réponse</label>
              <input id="answer" name="answer" className="field flex-1" style={{ minWidth: 200, fontSize: 18 }} placeholder="Ta réponse…" autoComplete="off" autoFocus required />
              <button className="btn btn-o" disabled={pending}>{pending ? "…" : "Valider"}</button>
            </div>
          )}
          <p className="mt-3" style={{ fontSize: 14, color: "#AFBBD0" }}>Essai {Math.min(tries + 1, maxTries)} sur {maxTries}</p>
          {state?.error && <p role="alert" className="toast toast-err mt-3">{state.error}</p>}
        </div>
      </form>

      <aside className="h-fit rounded-2xl p-6" style={{ background: "rgba(255,248,231,.06)", border: "1px solid rgba(255,248,231,.18)" }}>
        <h2 style={{ fontSize: 18, fontWeight: 600 }}>Indices</h2>
        {hints.length === 0 && <p className="mt-3" style={{ fontSize: 14, color: "#AFBBD0" }}>Ton père Noël n’a laissé aucun indice. Courage !</p>}
        <ul className="mt-3 flex flex-col gap-3">
          {hints.map((h, i) => (
            <li key={i} className="rounded-xl p-4" style={{ background: unlocked[i] ? "rgba(212,160,23,.15)" : "rgba(255,248,231,.05)" }}>
              <p style={{ fontSize: 13, fontWeight: 600, color: "#F1CF6A" }}>{unlocked[i] ? <Lightbulb size={14} style={{ display: "inline", verticalAlign: "-2px" }} aria-hidden="true" /> : <Lock size={14} style={{ display: "inline", verticalAlign: "-2px" }} aria-hidden="true" />} {h.title}</p>
              <p className="mt-1" style={{ fontSize: 15, color: unlocked[i] ? "#FFF8E7" : "#7D8AA3" }}>{unlocked[i] ?? "Encore verrouillé"}</p>
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}

function Confetti() {
  const colors = ["#B3122E", "#D4A017", "#0F5132", "#FFF8E7", "#F1CF6A"];
  return (
    <div aria-hidden="true" className="run" style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      {Array.from({ length: 40 }, (_, i) => (
        <span key={i} className="cf" style={{ left: `${(i * 37) % 100}%`, top: `${(i * 53) % 90}%`, width: 6 + (i % 3) * 3, background: colors[i % colors.length], transform: `rotate(${i * 29}deg)`, animationDelay: `${(i % 7) * 0.04}s` }} />
      ))}
    </div>
  );
}
