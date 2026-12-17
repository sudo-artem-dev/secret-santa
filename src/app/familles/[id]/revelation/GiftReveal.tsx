"use client";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { Check, Gift, Sparkles } from "lucide-react";

const Gift3D = dynamic(() => import("@/components/village3d/Gift3D"), { ssr: false });

/** Cadeau à ouvrir (3D, repli SVG sans WebGL). Le nom, déjà autorisé par le serveur, n'apparaît qu'à l'ouverture. */
export default function GiftReveal({ name, reason }: { name: string; reason: string }) {
  const [open, setOpen] = useState(false);
  const [shown, setShown] = useState(false);
  const [webgl, setWebgl] = useState<boolean | null>(null);
  useEffect(() => {
    let ok = false;
    try { const c = document.createElement("canvas"); ok = !!(c.getContext("webgl2") || c.getContext("webgl")); } catch {}
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setWebgl(ok);
  }, []);
  const openGift = () => { setOpen(true); if (!webgl) setShown(true); };

  return (
    <div className="mt-6 flex flex-col items-center text-center">
      <p className="pill" style={{ background: "#E3EFE7", color: "#0F5132" }}><Check size={14} aria-hidden="true" />{reason}</p>
      {!shown && (
        <button className="gift mt-6" onClick={openGift} disabled={open} aria-label="Ouvrir le cadeau" style={{ background: "none", border: 0, cursor: open ? "default" : "pointer" }}>
          {webgl ? (
            <div style={{ width: 340, height: 300, maxWidth: "85vw" }}>
              <Gift3D open={open} onOpened={() => setTimeout(() => setShown(true), 350)} />
            </div>
          ) : (
            <svg width="220" height="220" viewBox="0 0 300 300" aria-hidden="true">
              <rect x="50" y="130" width="200" height="140" rx="10" fill="#B3122E" />
              <rect x="135" y="130" width="30" height="140" fill="#D4A017" />
              <rect x="35" y="100" width="230" height="45" rx="8" fill="#8E0E24" />
              <rect x="135" y="100" width="30" height="45" fill="#D4A017" />
              <path d="M150 100c-20-40-70-45-70-15 0 18 40 15 70 15zm0 0c20-40 70-45 70-15 0 18-40 15-70 15z" fill="none" stroke="#D4A017" strokeWidth="10" />
            </svg>
          )}
          {!open && <p className="hand" style={{ fontSize: 30, color: "#0B1D3A" }}>Clique pour ouvrir ton cadeau</p>}
        </button>
      )}
      {shown && (
        <div className="pop mt-8" style={{ position: "relative" }}>
          <p style={{ fontSize: 18, color: "#5B6474" }}>Tu es le père Noël de</p>
          <p className="hand" style={{ fontSize: 96, lineHeight: 1, color: "#B3122E" }}>{name}</p>
          <p className="mt-2 flex justify-center gap-3" style={{ color: "#D4A017" }}><Sparkles size={36} aria-hidden="true" /><Gift size={36} color="#B3122E" aria-hidden="true" /><Sparkles size={36} aria-hidden="true" /></p>
        </div>
      )}
    </div>
  );
}
