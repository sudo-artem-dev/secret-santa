"use client";
import { useActionState, useState } from "react";
import { login, register } from "@/app/actions/auth";
import { Toast } from "@/components/Toast";
import { Submit } from "@/components/Submit";

export default function AuthForm({ next, initialMode }: { next?: string; initialMode: "login" | "register" }) {
  const [mode, setMode] = useState(initialMode);
  const [lState, loginAction] = useActionState(login, undefined);
  const [rState, registerAction] = useActionState(register, undefined);
  const isLogin = mode === "login";
  return (
    <div>
      <div role="tablist" className="flex gap-1 rounded-full p-1" style={{ background: "#F0E2C3" }}>
        <button role="tab" aria-selected={isLogin} className={`tab ${isLogin ? "on" : ""}`} onClick={() => setMode("login")}>Connexion</button>
        <button role="tab" aria-selected={!isLogin} className={`tab ${!isLogin ? "on" : ""}`} onClick={() => setMode("register")}>Inscription</button>
      </div>
      <h2 className="hand mt-8" style={{ fontSize: 44, lineHeight: 1, color: "#0B1D3A" }}>{isLogin ? "Bon retour au village" : "Rejoins le village"}</h2>
      <p className="mt-2" style={{ color: "#5B6474" }}>{isLogin ? "Connecte-toi pour retrouver tes familles." : "Crée ton compte en 30 secondes."}</p>
      <form key={mode} action={isLogin ? loginAction : registerAction} className="mt-6 flex flex-col gap-4">
        <input type="hidden" name="next" value={next ?? ""} />
        {!isLogin && (
          <div><label className="lbl" htmlFor="name">Prénom</label><input className="field" id="name" name="name" required autoComplete="given-name" /></div>
        )}
        <div><label className="lbl" htmlFor="email">Adresse e-mail</label><input className="field" id="email" name="email" type="email" required autoComplete="email" /></div>
        <div>
          <label className="lbl" htmlFor="password">Mot de passe</label>
          <input className="field" id="password" name="password" type="password" required minLength={isLogin ? 1 : 8} autoComplete={isLogin ? "current-password" : "new-password"} />
          {!isLogin && <p className="hint">8 caractères minimum, dont un chiffre.</p>}
        </div>
        <Toast state={isLogin ? lState : rState} />
        <Submit className="btn btn-p w-full">{isLogin ? "Se connecter" : "Créer mon compte"}</Submit>
      </form>
    </div>
  );
}
