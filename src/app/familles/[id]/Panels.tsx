"use client";
import { TriangleAlert, CircleCheck, Hourglass, Dices, Mail } from "lucide-react";
import { useActionState, useState } from "react";
import { runDraw, inviteByEmail } from "@/app/actions/family";
import { Toast } from "@/components/Toast";
import { Submit } from "@/components/Submit";
import { copyText } from "@/lib/copy";

export function DrawPanel({ familyId, members, complete, problems }: { familyId: string; members: number; complete: number; problems: string[] }) {
  const [state, action] = useActionState(runDraw.bind(null, familyId), undefined);
  const tooFew = members < 3;
  const blocked = tooFew || problems.length > 0;
  return (
    <form action={action} className="mt-3 flex flex-col gap-3">
      <ul className="flex flex-col gap-1.5" style={{ fontSize: 14 }}>
        <li className="flex items-center gap-2">{tooFew ? <TriangleAlert size={16} color="#B3122E" aria-hidden="true" /> : <CircleCheck size={16} color="#0F5132" aria-hidden="true" />}{members} membre{members > 1 ? "s" : ""} inscrit{members > 1 ? "s" : ""} {tooFew && "(3 minimum)"}</li>
        <li className="flex items-center gap-2">{complete === members ? <CircleCheck size={16} color="#0F5132" aria-hidden="true" /> : <Hourglass size={16} color="#6B4A00" aria-hidden="true" />}{complete} profil{complete > 1 ? "s" : ""} complet{complete > 1 ? "s" : ""} sur {members}</li>
      </ul>
      {problems.map((p) => (
        <div key={p} className="rounded-xl p-3" style={{ background: "#FCEBEE", color: "#8E0E24", fontSize: 14 }}>
          <b>Exclusions incompatibles</b><br />{p}
        </div>
      ))}
      <Toast state={state} />
      <Submit className="btn btn-p" pendingText="On mélange les noms…" disabled={blocked}>{blocked ? "Tirage bloqué" : <><Dices className="i" aria-hidden="true" />Lancer le tirage</>}</Submit>
      <p className="hint">Le tirage est définitif et anonyme, même pour toi.</p>
    </form>
  );
}

export function InvitePanel({ familyId, link, code }: { familyId: string; link: string; code: string }) {
  const [copied, setCopied] = useState(false);
  const [state, action] = useActionState(inviteByEmail.bind(null, familyId), undefined);
  return (
    <div className="card flex flex-col gap-3 p-6">
      <h2 style={{ fontSize: 18, fontWeight: 600 }}>Inviter</h2>
      <label className="lbl" htmlFor="invite-link" style={{ marginBottom: 0 }}>Lien d’invitation · code <code>{code}</code></label>
      <div className="flex gap-2">
        <input id="invite-link" className="field" readOnly value={link} onFocus={(e) => e.target.select()} style={{ fontSize: 13 }} />
        <button type="button" className={`btn ${copied ? "copied" : "btn-g"}`} onClick={async () => { const ok = await copyText(link); if (!ok) (document.getElementById("invite-link") as HTMLInputElement | null)?.select(); setCopied(ok); if (ok) setTimeout(() => setCopied(false), 2000); }}>
          {copied ? "Copié !" : "Copier"}
        </button>
      </div>
      <form action={action} className="flex flex-col gap-2">
        <input className="field" name="emails" placeholder="E-mails, séparés par des virgules" />
        <Toast state={state} />
        <Submit className="btn btn-g"><Mail className="i" aria-hidden="true" />Inviter par e-mail</Submit>
      </form>
    </div>
  );
}
