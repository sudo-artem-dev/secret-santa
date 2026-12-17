"use client";
import { useActionState } from "react";
import { Plus } from "lucide-react";
import { addInterest } from "@/app/actions/admin";
import { Toast } from "@/components/Toast";
import { Submit } from "@/components/Submit";

export function AddInterest() {
  const [state, action] = useActionState(addInterest, undefined);
  return (
    <form action={action} className="mt-5 flex flex-col gap-2" style={{ maxWidth: 460 }}>
      <label className="lbl" htmlFor="new-interest" style={{ marginBottom: 0 }}>Nouvel intérêt</label>
      <div className="flex gap-2">
        <input id="new-interest" name="label" className="field" placeholder="ex. Escape games" maxLength={30} required />
        <Submit className="btn btn-p" pendingText="Ajout…"><Plus size={16} aria-hidden="true" />Ajouter</Submit>
      </div>
      <Toast state={state} />
    </form>
  );
}
