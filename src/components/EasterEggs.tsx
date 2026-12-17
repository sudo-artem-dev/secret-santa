"use client";
import { Sparkles, Gift } from "lucide-react";
import { useEffect, useState } from "react";

const KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];

/** Œufs de Noël : code Konami → traîneau ; taper "hohoho" → message du père Noël */
export default function EasterEggs() {
  const [sleigh, setSleigh] = useState(0);
  const [ho, setHo] = useState(false);
  useEffect(() => {
    let seq: string[] = [];
    let typed = "";
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA")) return;
      seq = [...seq, e.key.length === 1 ? e.key.toLowerCase() : e.key].slice(-KONAMI.length);
      if (seq.join() === KONAMI.join()) { setSleigh((s) => s + 1); seq = []; window.dispatchEvent(new Event("sss:sleigh")); }
      typed = (typed + (e.key.length === 1 ? e.key.toLowerCase() : "")).slice(-6);
      if (typed === "hohoho") { setHo(true); setTimeout(() => setHo(false), 3500); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  return (
    <>
      {sleigh > 0 && (
        <div key={sleigh} aria-hidden="true" style={{ position: "fixed", top: "18%", left: 0, zIndex: 60, pointerEvents: "none", fontSize: 56, animation: "sleigh 6s linear forwards", whiteSpace: "nowrap" }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6, color: "#D4A017" }}><Sparkles size={28} /><Sparkles size={20} /><Sleigh /></span>
        </div>
      )}
      {ho && (
        <div role="status" style={{ position: "fixed", bottom: 24, left: "50%", transform: "translateX(-50%)", zIndex: 60, background: "#B3122E", color: "#FFF8E7", padding: "14px 22px", borderRadius: 999, fontWeight: 600 }}>
          <Gift size={18} style={{ display: "inline", verticalAlign: "-3px", marginRight: 6 }} aria-hidden="true" />Ho ho ho ! Le père Noël t’a vu… sois sage !
        </div>
      )}
      <style>{`@keyframes sleigh{from{transform:translateX(-40vw) translateY(0)}50%{transform:translateX(50vw) translateY(-40px)}to{transform:translateX(110vw) translateY(10px)}}`}</style>
    </>
  );
}

function Sleigh() {
  return (
    <svg width="180" height="70" viewBox="0 0 180 70" aria-hidden="true">
      <g fill="#6B4423"><path d="M8 30l14-6 6 10 14-10 4 4-10 10h-6l-4 14h-4l2-14-8-2z" /><path d="M48 30l14-6 6 10 14-10 4 4-10 10h-6l-4 14h-4l2-14-8-2z" /></g>
      <path d="M86 34h6M46 34h6" stroke="#D4A017" strokeWidth="2" />
      <path d="M100 20h50l10 22h-64z" fill="#B3122E" /><path d="M94 50h72q8 0 10-8" fill="none" stroke="#D4A017" strokeWidth="4" strokeLinecap="round" />
      <circle cx="132" cy="12" r="8" fill="#FFF8E7" /><path d="M124 10l8-10 8 10z" fill="#B3122E" /><circle cx="132" cy="0" r="3" fill="#FFF8E7" />
      <rect x="140" y="8" width="12" height="12" fill="#0F5132" /><rect x="145" y="8" width="2" height="12" fill="#D4A017" />
    </svg>
  );
}
