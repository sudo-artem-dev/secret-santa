"use client";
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
      if (seq.join() === KONAMI.join()) { setSleigh((s) => s + 1); seq = []; }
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
          🦌🦌🦌🛷🎅 <span style={{ fontSize: 24 }}>✨✨✨</span>
        </div>
      )}
      {ho && (
        <div role="status" style={{ position: "fixed", bottom: 24, left: "50%", transform: "translateX(-50%)", zIndex: 60, background: "#B3122E", color: "#FFF8E7", padding: "14px 22px", borderRadius: 999, fontWeight: 600 }}>
          🎅 Ho ho ho ! Le père Noël t’a vu… sois sage !
        </div>
      )}
      <style>{`@keyframes sleigh{from{transform:translateX(-40vw) translateY(0)}50%{transform:translateX(50vw) translateY(-40px)}to{transform:translateX(110vw) translateY(10px)}}`}</style>
    </>
  );
}
