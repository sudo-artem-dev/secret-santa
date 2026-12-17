"use client";
import { Check, Gift, Sparkles } from "lucide-react";
import { useState } from "react";

/** Paquet cadeau à ouvrir : le nom (déjà autorisé par le serveur) n'apparaît qu'au clic. */
export default function GiftReveal({ name, reason }: { name: string; reason: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="mt-6 flex flex-col items-center text-center">
      <p className="pill" style={{ background: "#E3EFE7", color: "#0F5132" }}><Check size={14} aria-hidden="true" />{reason}</p>
      {!open ? (
        <button className="gift mt-8" onClick={() => setOpen(true)} aria-label="Ouvrir le cadeau" style={{ background: "none", border: 0, cursor: "pointer" }}>
          <svg width="220" height="220" viewBox="0 0 300 300" aria-hidden="true">
            <rect x="50" y="130" width="200" height="140" rx="10" fill="#B3122E" />
            <rect x="135" y="130" width="30" height="140" fill="#D4A017" />
            <rect x="35" y="100" width="230" height="45" rx="8" fill="#8E0E24" />
            <rect x="135" y="100" width="30" height="45" fill="#D4A017" />
            <path d="M150 100c-20-40-70-45-70-15 0 18 40 15 70 15zm0 0c20-40 70-45 70-15 0 18-40 15-70 15z" fill="none" stroke="#D4A017" strokeWidth="10" />
          </svg>
          <p className="hand" style={{ fontSize: 30, color: "#0B1D3A" }}>Clique pour ouvrir ton cadeau</p>
        </button>
      ) : (
        <div className="pop mt-8 run2" style={{ position: "relative" }}>
          <p style={{ fontSize: 18, color: "#5B6474" }}>Tu es le père Noël de</p>
          <p className="hand" style={{ fontSize: 96, lineHeight: 1, color: "#B3122E" }}>{name}</p>
          <p className="mt-2 flex justify-center gap-3" style={{ color: "#D4A017" }}><Sparkles size={36} aria-hidden="true" /><Gift size={36} color="#B3122E" aria-hidden="true" /><Sparkles size={36} aria-hidden="true" /></p>
        </div>
      )}
    </div>
  );
}
