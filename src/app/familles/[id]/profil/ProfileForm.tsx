"use client";
import { X } from "lucide-react";
import { InterestIcon } from "@/components/InterestIcon";
import { useActionState, useState } from "react";
import Link from "next/link";
import { saveProfile } from "@/app/actions/family";
import { Toast } from "@/components/Toast";
import { Submit } from "@/components/Submit";

type P = {
  familyId: string; locked: boolean;
  interests: { key: string; label: string }[]; selected: string[];
  others: { id: string; name: string; ini: string; color: string }[]; excluded: string[];
};

export default function ProfileForm({ familyId, locked, interests, selected, others, excluded }: P) {
  const [state, action] = useActionState(saveProfile.bind(null, familyId), undefined);
  const [sel, setSel] = useState(new Set(selected));
  const [ex, setEx] = useState(new Set(excluded));
  const toggle = (s: Set<string>, set: (v: Set<string>) => void, k: string) => { const n = new Set(s); if (n.has(k)) n.delete(k); else n.add(k); set(n); };
  const maxEx = others.length - 1;

  return (
    <form action={action} className="mt-8 flex flex-col gap-8">
      <fieldset disabled={locked} className="card p-6 sm:p-8">
        <legend className="sr-only">Ce que j’aime</legend>
        <div className="flex items-baseline justify-between">
          <h2 style={{ fontSize: 20, fontWeight: 600 }}>Ce que j’aime</h2>
          <p style={{ fontSize: 14, color: "#5B6474" }}>{sel.size} choisi{sel.size > 1 ? "s" : ""}</p>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {interests.map((i) => (
            <label key={i.key} className={`chip ${sel.has(i.key) ? "on" : ""}`}>
              <input type="checkbox" name="interests" value={i.key} checked={sel.has(i.key)} onChange={() => toggle(sel, setSel, i.key)} className="sr-only" />
              <InterestIcon k={i.key} />{i.label}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset disabled={locked} className="card p-6 sm:p-8">
        <h2 style={{ fontSize: 20, fontWeight: 600 }}>Je préfère ne pas offrir à…</h2>
        <p className="mt-2" style={{ fontSize: 14, color: "#5B6474", lineHeight: 1.5 }}>
          Ton conjoint, à qui tu offres déjà un cadeau, ou la personne tirée l’an dernier. Ce choix reste privé : seul l’algorithme du tirage le connaît.
        </p>
        {others.length === 0 ? (
          <p className="mt-4" style={{ color: "#5B6474" }}>Personne d’autre dans la famille pour l’instant.</p>
        ) : (
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {others.map((p) => {
              const on = ex.has(p.id);
              const off = !on && ex.size >= maxEx;
              return (
                <label key={p.id} className={`pick ${on ? "on" : ""} ${off ? "off" : ""}`}>
                  <input type="checkbox" name="exclude" value={p.id} checked={on} disabled={off} onChange={() => toggle(ex, setEx, p.id)} className="sr-only" />
                  <span className="av" style={{ background: p.color }}>{p.ini}</span>
                  <span className="flex-1" style={{ fontWeight: 500 }}>{p.name}</span>
                  <span style={{ fontSize: 13, color: on ? "#B3122E" : "#5B6474" }}>{on ? <span className="inline-flex items-center gap-1"><X size={14} aria-hidden="true" />Exclu·e</span> : "Exclure"}</span>
                </label>
              );
            })}
          </div>
        )}
      </fieldset>
      <Toast state={locked ? { error: "Le tirage a eu lieu : ton profil est figé." } : state} />
      {!locked && (
        <div className="flex flex-wrap gap-3">
          <Submit>Enregistrer mon profil</Submit>
          <Link className="btn btn-g" href={`/familles/${familyId}`}>Retour à la famille</Link>
        </div>
      )}
    </form>
  );
}
