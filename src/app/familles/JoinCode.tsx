"use client";
import { KeyRound } from "lucide-react";
import { useActionState, useState } from "react";
import { joinFamily } from "@/app/actions/family";
import { Submit } from "@/components/Submit";

export default function JoinCode() {
  const [open, setOpen] = useState(false);
  const [state, action] = useActionState(joinFamily, undefined);
  if (!open) return <button className="btn btn-g" onClick={() => setOpen(true)}><KeyRound className="i" aria-hidden="true" />Rejoindre avec un code</button>;
  return (
    <form action={action} className="flex flex-wrap items-start gap-2">
      <div>
        <input className="field" name="code" placeholder="Code ou lien d’invitation" autoFocus required style={{ width: 240 }} aria-invalid={!!state?.error} />
        {state?.error && <p className="hint" style={{ color: "#B3122E" }}>{state.error}</p>}
      </div>
      <Submit className="btn btn-p">Rejoindre</Submit>
    </form>
  );
}
