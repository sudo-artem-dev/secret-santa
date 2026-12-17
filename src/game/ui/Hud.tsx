"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Menu, Volume2, VolumeX, X, Check, MapPin, Gift, LayoutList, LogOut, Play, Keyboard, Gauge, ChevronRight, Loader2 } from "lucide-react";
import { useProgress } from "@react-three/drei";
import { gameState, useGameState, type Interaction } from "../engine/GameState";
import { input } from "../engine/InputManager";
import { audio } from "../engine/AudioManager";
import { interactions } from "../engine/InteractionManager";
import { portals } from "../engine/PortalManager";
import { playerPose } from "../engine/CameraController";
import { BUILDINGS, OUTDOOR, doorstep, objectives } from "../world/layout";
import type { WorldData } from "../world/types";

const S = {
  card: { background: "rgba(11,29,58,.78)", border: "1px solid rgba(255,248,231,.16)", borderRadius: 14, color: "#FFF8E7", backdropFilter: "blur(6px)" } as React.CSSProperties,
};

export function lockPointer(canvas: HTMLElement | null) {
  if (!canvas || matchMedia("(pointer: coarse)").matches) return;
  try {
    const r = canvas.requestPointerLock() as unknown as Promise<void> | undefined;
    // verrou refusé (navigateur intégré, iframe…) : on reste en jeu, regard au clic-glisser
    if (r && typeof r.catch === "function") r.catch(() => {});
  } catch { /* idem */ }
}

/* ---------- Écran de chargement (progression réelle des modèles) ---------- */
export function LoadingScreen({ onEnter, userName }: { onEnter: () => void; userName: string }) {
  const { progress, active, loaded, total } = useProgress();
  const started = useGameState((s) => s.started);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!active && progress >= 100) { const t = setTimeout(() => setReady(true), 250); return () => clearTimeout(t); }
  }, [active, progress]);
  if (started) return null;
  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center" style={{ background: ready ? "rgba(11,29,58,.55)" : "#0B1D3A", transition: "background .6s" }}>
      <div className="mx-4 w-full max-w-lg p-8 text-center" style={S.card}>
        <Gift size={40} strokeWidth={1.5} className="mx-auto" style={{ color: "#D4A017" }} aria-hidden="true" />
        <h1 className="hand mt-3" style={{ fontSize: 44, lineHeight: 1 }}>Le village du Père Noël</h1>
        <p className="mt-3" style={{ color: "#C9D3E3", lineHeight: 1.55 }}>
          Bonjour {userName} ! Explore le village à la première personne : chaque bâtiment correspond à une étape de ton Secret Santa.
        </p>
        {!ready ? (
          <div className="mt-6" aria-live="polite">
            <div style={{ height: 8, borderRadius: 99, background: "rgba(255,248,231,.15)", overflow: "hidden" }}>
              <div style={{ width: `${progress}%`, height: "100%", background: "#D4A017", transition: "width .2s" }} />
            </div>
            <p className="mt-2" style={{ fontSize: 13, color: "#AFBBD0" }}>Chargement des modèles 3D… {Math.round(progress)} % ({loaded}/{total})</p>
          </div>
        ) : (
          <>
            <button className="btn btn-o mt-6" style={{ minHeight: 52, fontSize: 17, padding: "0 28px" }} onClick={onEnter} autoFocus>
              <Play className="i" aria-hidden="true" />Entrer dans le village
            </button>
            <Controls />
          </>
        )}
        <p className="mt-5" style={{ fontSize: 13 }}><Link href="/familles" style={{ color: "#AFBBD0" }}>Préférer le mode classique (2D)</Link></p>
      </div>
    </div>
  );
}

function Controls() {
  const touch = typeof window !== "undefined" && matchMedia("(pointer: coarse)").matches;
  const rows = touch
    ? [["Joystick gauche", "se déplacer"], ["Glisser à droite", "regarder"], ["Bouton E", "interagir"]]
    : [["Z Q S D / W A S D", "se déplacer"], ["Souris (ou clic + glisser)", "regarder"], ["Maj", "courir"], ["E", "interagir"], ["Échap", "menu / fermer"]];
  return (
    <dl className="mx-auto mt-6 grid max-w-sm grid-cols-2 gap-x-4 gap-y-1.5 text-left" style={{ fontSize: 14 }}>
      {rows.map(([k, v]) => (
        <div key={k} className="contents">
          <dt style={{ textAlign: "right" }}><kbd style={{ background: "rgba(255,248,231,.14)", borderRadius: 6, padding: "2px 8px", fontFamily: "inherit" }}>{k}</kbd></dt>
          <dd style={{ margin: 0, color: "#C9D3E3" }}>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

/* ---------- Mission du moment ---------- */
export function Mission({ data }: { data: WorldData }) {
  const [open, setOpen] = useState(() => typeof window === "undefined" || window.innerWidth > 700);
  const list = objectives(data);
  const next = list.find((o) => !o.done);
  const b = next ? BUILDINGS.find((x) => x.id === next.where) : null;
  return (
    <div className="pointer-events-auto absolute left-3 top-3 z-10 w-[min(330px,calc(100vw-120px))] p-4" style={S.card}>
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p style={{ fontSize: 12, fontWeight: 600, letterSpacing: 1.2, textTransform: "uppercase", color: "#D4A017" }}>
            {data.family ? `${data.family.name} · ${data.family.countdown}` : "Aucune famille"}
          </p>
          <p className="mt-1" style={{ fontSize: 16, fontWeight: 600 }}>{next ? next.label : "Tout est prêt ! Joyeux Noël"}</p>
          {b && <p className="mt-0.5 flex items-center gap-1" style={{ fontSize: 13, color: "#C9D3E3" }}><MapPin size={14} aria-hidden="true" />{b.name}</p>}
        </div>
        <button className="ibtn" style={{ color: "#FFF8E7", width: 32, height: 32 }} onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Afficher les étapes">
          <ChevronRight size={18} style={{ transform: open ? "rotate(90deg)" : "none", transition: "transform .15s" }} />
        </button>
      </div>
      {open && (
        <ol className="mt-3 grid gap-1.5" style={{ fontSize: 13.5 }}>
          {list.map((o, i) => (
            <li key={o.id} className="flex items-center gap-2" style={{ color: o.done ? "#9fd9b4" : o === next ? "#FFF8E7" : "#8d9ab0" }}>
              <span className="inline-flex items-center justify-center" style={{ width: 20, height: 20, borderRadius: 99, flex: "none", background: o.done ? "#0F5132" : o === next ? "#D4A017" : "rgba(255,248,231,.12)", color: o === next ? "#0B1D3A" : "#FFF8E7", fontSize: 11, fontWeight: 700 }}>
                {o.done ? <Check size={13} strokeWidth={3} /> : i + 1}
              </span>
              {o.label}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

/* ---------- Minimap ---------- */
export function Minimap({ data }: { data: WorldData }) {
  const arrow = useRef<SVGGElement>(null);
  const next = objectives(data).find((o) => !o.done);
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      arrow.current?.setAttribute("transform", `translate(${playerPose.x} ${playerPose.z}) rotate(${(-playerPose.yaw * 180) / Math.PI})`);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <div className="pointer-events-none absolute bottom-3 right-3 z-10 p-2 max-sm:hidden" style={{ ...S.card, borderRadius: 999 }}>
      <svg width="150" height="150" viewBox="-34 -34 68 68" role="img" aria-label="Carte du village">
        <circle r="33" fill="#e9eef5" opacity=".14" />
        <circle r="6.4" fill="none" stroke="#C9A578" strokeWidth="1.2" opacity=".6" />
        <circle r="2.4" fill="#0F5132" stroke="#D4A017" strokeWidth=".8" />
        {BUILDINGS.map((b) => {
          const hot = next?.where === b.id;
          const w = b.rot % 2 ? b.depth * 3 : 6, h = b.rot % 2 ? 6 : b.depth * 3;
          const d = doorstep(b, 0);
          return (
            <g key={b.id}>
              <rect x={b.pos[0] - w / 2} y={b.pos[1] - h / 2} width={w} height={h} rx="1" fill={hot ? "#D4A017" : "#B3122E"} opacity={hot ? 1 : 0.85}>
                {hot && <animate attributeName="opacity" values="1;.45;1" dur="1.4s" repeatCount="indefinite" />}
              </rect>
              <circle cx={d[0]} cy={d[1]} r=".9" fill="#FFF8E7" />
            </g>
          );
        })}
        <circle cx={OUTDOOR.guide[0]} cy={OUTDOOR.guide[1]} r="1" fill="#9fd9b4" />
        <g ref={arrow}><path d="M0 -3 L2.2 2.4 L0 1.2 L-2.2 2.4 Z" fill="#FFF8E7" stroke="#0B1D3A" strokeWidth=".5" /></g>
      </svg>
    </div>
  );
}

/* ---------- Invite d'interaction, viseur, transition de zone ---------- */
export function Prompt({ touch }: { touch: boolean }) {
  const focus = useGameState((s) => s.focus);
  const panel = useGameState((s) => s.panel);
  const started = useGameState((s) => s.started);
  const toggles = useGameState((s) => s.toggles);
  if (!started || panel) return null;
  const label = focus ? (focus.labelOn && toggles[(focus.action as { key?: string }).key ?? ""] ? focus.labelOn : focus.label) : "";
  return (
    <>
      {!touch && <div className="pointer-events-none absolute left-1/2 top-1/2 z-10 -translate-x-1/2 -translate-y-1/2" style={{ width: 6, height: 6, borderRadius: 99, background: focus ? "#D4A017" : "rgba(255,248,231,.8)", boxShadow: "0 0 0 2px rgba(11,29,58,.5)" }} />}
      {focus && (
        <div className={`pointer-events-none absolute ${touch ? "bottom-52" : "bottom-24"} left-1/2 z-10 flex max-w-[90vw] -translate-x-1/2 items-center gap-3 px-4 py-2.5`} style={{ ...S.card, borderRadius: 999 }} role="status">
          {!touch && <kbd style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: 28, height: 28, borderRadius: 7, background: "#D4A017", color: "#0B1D3A", fontWeight: 700, fontFamily: "inherit" }}>E</kbd>}
          <span style={{ fontSize: 15, fontWeight: 500 }}>{label}</span>
        </div>
      )}
    </>
  );
}

/** Message éphémère (objets allumés, petites actions) */
export function GameToast() {
  const toast = useGameState((s) => s.toast);
  const [shown, setShown] = useState<typeof toast>(null);
  useEffect(() => {
    if (!toast) return;
    const t1 = setTimeout(() => setShown(toast), 0);
    const t2 = setTimeout(() => setShown(null), 3200);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [toast]);
  if (!shown) return null;
  return (
    <div key={shown.k} className="pointer-events-none absolute left-1/2 top-20 z-10 max-w-[90vw] -translate-x-1/2 px-5 py-3 text-center" style={{ ...S.card, borderColor: "rgba(212,160,23,.6)", animation: "zban 3.2s ease forwards" }} role="status">
      <span style={{ fontSize: 15 }}>{shown.text}</span>
    </div>
  );
}

export function ZoneBanner() {
  const zone = useGameState((s) => s.zone);
  const [shown, setShown] = useState<{ id: string; name: string; sub: string; k: number } | null>(null);
  const last = useRef<string | null>(null);
  useEffect(() => {
    if (zone === last.current) return;
    last.current = zone;
    const z = portals.byId(zone);
    const t1 = setTimeout(() => setShown(z ? { ...z, k: Date.now() } : null), 0);
    const t2 = z ? setTimeout(() => setShown(null), 2800) : undefined;
    return () => { clearTimeout(t1); if (t2) clearTimeout(t2); };
  }, [zone]);
  if (!shown) return null;
  return (
    <>
      <div key={`f${shown.k}`} className="pointer-events-none absolute inset-0 z-[5]" style={{ background: "#0B1D3A", animation: "zfade .7s ease-out forwards" }} />
      <div key={shown.k} className="pointer-events-none absolute left-1/2 top-[18%] z-10 -translate-x-1/2 text-center" style={{ color: "#FFF8E7", textShadow: "0 2px 12px rgba(0,0,0,.6)", animation: "zban 2.8s ease forwards" }}>
        <p className="hand" style={{ fontSize: 46, lineHeight: 1 }}>{shown.name}</p>
        <p className="mt-1" style={{ fontSize: 15 }}>{shown.sub}</p>
      </div>
      <style>{`@keyframes zfade{from{opacity:.55}to{opacity:0}}@keyframes zban{0%{opacity:0;transform:translate(-50%,8px)}12%,80%{opacity:1;transform:translate(-50%,0)}100%{opacity:0}}`}</style>
    </>
  );
}

/* ---------- Barre d'outils + menu pause ---------- */
export function TopRight({ canvas }: { canvas: () => HTMLElement | null }) {
  const muted = useGameState((s) => s.muted);
  const started = useGameState((s) => s.started);
  if (!started) return null;
  return (
    <div className="pointer-events-auto absolute right-3 top-3 z-10 flex gap-2">
      <button className="ibtn" style={{ ...S.card, borderRadius: 999, color: "#FFF8E7" }} onClick={() => { audio.setMuted(!muted); gameState.set({ muted: !muted }); }} aria-label={muted ? "Activer le son" : "Couper le son"}>
        {muted ? <VolumeX size={20} /> : <Volume2 size={20} />}
      </button>
      <button className="ibtn" style={{ ...S.card, borderRadius: 999, color: "#FFF8E7" }} onClick={() => { document.exitPointerLock?.(); gameState.set({ paused: true }); void canvas; }} aria-label="Menu">
        <Menu size={20} />
      </button>
    </div>
  );
}

export function PauseMenu({ canvas }: { canvas: () => HTMLElement | null }) {
  const paused = useGameState((s) => s.paused);
  const panel = useGameState((s) => s.panel);
  const quality = useGameState((s) => s.quality);
  const muted = useGameState((s) => s.muted);
  if (!paused || panel) return null;
  const resume = () => { gameState.set({ paused: false }); lockPointer(canvas()); };
  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center" style={{ background: "rgba(11,29,58,.6)" }} role="dialog" aria-modal="true" aria-label="Pause">
      <div className="mx-4 w-full max-w-sm p-6" style={S.card}>
        <h2 className="hand text-center" style={{ fontSize: 40, lineHeight: 1 }}>Pause</h2>
        <div className="mt-5 grid gap-2.5">
          <button className="btn btn-o" onClick={resume} autoFocus><Play className="i" aria-hidden="true" />Reprendre</button>
          <button className="btn btn-n" onClick={() => { audio.setMuted(!muted); gameState.set({ muted: !muted }); }}>
            {muted ? <VolumeX className="i" aria-hidden="true" /> : <Volume2 className="i" aria-hidden="true" />}Son : {muted ? "coupé" : "activé"}
          </button>
          <button className="btn btn-n" onClick={() => { const q = quality === "haute" ? "basse" : "haute"; localStorage.setItem("sss:quality", q); gameState.set({ quality: q }); }}>
            <Gauge className="i" aria-hidden="true" />Qualité : {quality}
          </button>
          <Link className="btn btn-n" href="/familles"><LayoutList className="i" aria-hidden="true" />Mode classique (2D)</Link>
          <Link className="btn btn-n" href="/"><LogOut className="i" aria-hidden="true" />Quitter le village</Link>
        </div>
        <details className="mt-4" style={{ fontSize: 14 }}>
          <summary className="flex cursor-pointer items-center gap-2" style={{ color: "#C9D3E3" }}><Keyboard size={16} aria-hidden="true" />Commandes</summary>
          <Controls />
        </details>
      </div>
    </div>
  );
}

/* ---------- Interfaces ouvertes depuis les bornes ---------- */
export function PanelHost({ data, canvas }: { data: WorldData; canvas: () => HTMLElement | null }) {
  const panel = useGameState((s) => s.panel);
  const router = useRouter();
  const lastFamily = useRef<string | null>(null);

  const close = () => {
    const p = gameState.get().panel;
    gameState.set({ panel: null });
    audio.bells(false);
    if (p?.kind === "ui") {
      const fid = lastFamily.current;
      lastFamily.current = null;
      if (fid && fid !== data.family?.id) router.replace(`/village?f=${fid}`, { scroll: false });
      else router.refresh(); // l'état du monde (boules, missions) suit les actions faites dans l'interface
    }
    lockPointer(canvas());
  };

  useEffect(() => {
    if (!panel) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { e.preventDefault(); close(); } };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (!panel) return null;
  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center p-2 sm:p-6" style={{ background: "rgba(11,29,58,.45)" }} onClick={(e) => { if (e.target === e.currentTarget) close(); }}>
      {panel.kind === "ui" ? (
        <Screen panel={panel} onClose={close} onPath={(p) => {
          const m = p.match(/^\/familles\/([^/]+)/);
          if (m && m[1] !== "nouvelle") lastFamily.current = m[1];
          if (p === "/" || p.startsWith("/village") || p.startsWith("/connexion")) close();
        }} />
      ) : panel.kind === "info" && panel.title === "families" ? (
        <Families data={data} onClose={close} />
      ) : panel.kind === "dialog" || panel.kind === "info" ? (
        <Dialog panel={panel} onClose={close} />
      ) : null}
    </div>
  );
}

/** Écran de borne : la vraie page Next.js dans une iframe (même origine, cookies de session inclus) */
function Screen({ panel, onClose, onPath }: { panel: Extract<Interaction, { kind: "ui" }>; onClose: () => void; onPath: (p: string) => void }) {
  const [loading, setLoading] = useState(true);
  const ref = useRef<HTMLIFrameElement>(null);
  const onLoad = () => {
    setLoading(false);
    const w = ref.current?.contentWindow;
    if (!w) return;
    try {
      w.document.documentElement.classList.add("embed");
      w.addEventListener("keydown", (e) => { if (e.key === "Escape") onClose(); });
      onPath(w.location.pathname);
    } catch { /* page d'une autre origine : rien à faire */ }
  };
  return (
    <div className="flex h-full max-h-[880px] w-full max-w-[1180px] flex-col overflow-hidden" style={{ borderRadius: 18, border: "10px solid #6B4423", boxShadow: "0 0 0 2px #D4A017, 0 30px 80px rgba(0,0,0,.55)", background: "#FFF8E7", animation: "scr .28s ease-out" }} role="dialog" aria-modal="true" aria-label={panel.title}>
      <div className="flex items-center gap-3 px-4" style={{ minHeight: 48, background: "#0B1D3A", color: "#FFF8E7" }}>
        <Gift size={18} style={{ color: "#D4A017" }} aria-hidden="true" />
        <p className="flex-1 truncate" style={{ fontWeight: 600 }}>{panel.title}</p>
        <span className="max-sm:hidden" style={{ fontSize: 12.5, color: "#AFBBD0" }}>Échap pour revenir au village</span>
        <button className="ibtn" style={{ color: "#FFF8E7", width: 38, height: 38 }} onClick={onClose} aria-label="Fermer"><X size={20} /></button>
      </div>
      <div className="relative flex-1">
        {loading && <div className="absolute inset-0 flex items-center justify-center" style={{ color: "#5B6474" }}><Loader2 className="animate-spin" aria-hidden="true" /><span className="ml-2">Allumage de l’écran…</span></div>}
        <iframe ref={ref} src={panel.url} title={panel.title} onLoad={onLoad} className="absolute inset-0 h-full w-full" style={{ border: 0, opacity: loading ? 0 : 1, transition: "opacity .2s" }} />
      </div>
      <style>{`@keyframes scr{from{opacity:0;transform:scale(.96)}to{opacity:1;transform:none}}`}</style>
    </div>
  );
}

function Dialog({ panel, onClose }: { panel: Extract<Interaction, { kind: "dialog" | "info" }>; onClose: () => void }) {
  const lines = panel.kind === "dialog" ? panel.lines : [panel.text];
  const [i, setI] = useState(0);
  const last = i >= lines.length - 1;
  return (
    <div className="mx-auto w-full max-w-xl p-6" style={{ ...S.card, background: "rgba(11,29,58,.92)", alignSelf: "flex-end", marginBottom: "8vh" }} role="dialog" aria-modal="true" aria-label={panel.title}>
      <p className="hand" style={{ fontSize: 30, lineHeight: 1, color: "#D4A017" }}>{panel.title}</p>
      <p className="mt-3" style={{ fontSize: 17, lineHeight: 1.55, minHeight: 54 }}>{lines[i]}</p>
      <div className="mt-4 flex items-center justify-between">
        <span style={{ fontSize: 13, color: "#AFBBD0" }}>{lines.length > 1 ? `${i + 1} / ${lines.length}` : ""}</span>
        <button className="btn btn-o" autoFocus onClick={() => (last ? onClose() : setI(i + 1))}>{last ? "Fermer" : "Suite"}</button>
      </div>
    </div>
  );
}

function Families({ data, onClose }: { data: WorldData; onClose: () => void }) {
  const router = useRouter();
  return (
    <div className="w-full max-w-md p-6" style={S.card} role="dialog" aria-modal="true" aria-label="Changer de famille">
      <p className="hand" style={{ fontSize: 32, lineHeight: 1, color: "#D4A017" }}>Panneau du village</p>
      <p className="mt-2" style={{ color: "#C9D3E3" }}>Le village s’adapte à la famille choisie : sapin, missions et bornes.</p>
      <div className="mt-4 grid gap-2">
        {data.families.length === 0 && <p style={{ color: "#AFBBD0" }}>Tu n’as pas encore de famille. Le registre de la Maison du Père Noël t’attend.</p>}
        {data.families.map((f) => (
          <button key={f.id} className={`btn ${f.id === data.family?.id ? "btn-o" : "btn-n"}`} onClick={() => { router.replace(`/village?f=${f.id}`, { scroll: false }); onClose(); }}>
            {f.name}
          </button>
        ))}
        <button className="btn btn-n" onClick={() => gameState.set({ panel: { kind: "ui", title: "Mes familles", url: "/familles" } })}>Créer ou rejoindre une famille</button>
      </div>
    </div>
  );
}

/* ---------- Contrôles tactiles ---------- */
export function TouchControls() {
  const started = useGameState((s) => s.started);
  const panel = useGameState((s) => s.panel);
  const focus = useGameState((s) => s.focus);
  const knob = useRef<HTMLDivElement>(null);
  const joy = useRef<{ id: number; x: number; y: number } | null>(null);
  const look = useRef<{ id: number; x: number; y: number } | null>(null);
  if (!started || panel) return null;
  const R = 50;
  return (
    <>
      {/* zone de regard : toute la moitié droite */}
      <div className="absolute inset-y-0 right-0 z-[6] w-1/2" style={{ touchAction: "none" }}
        onPointerDown={(e) => { look.current = { id: e.pointerId, x: e.clientX, y: e.clientY }; (e.target as HTMLElement).setPointerCapture(e.pointerId); }}
        onPointerMove={(e) => { const l = look.current; if (!l || l.id !== e.pointerId) return; input.addLook(e.clientX - l.x, e.clientY - l.y); l.x = e.clientX; l.y = e.clientY; }}
        onPointerUp={() => { look.current = null; }} />
      <div className="absolute bottom-8 left-8 z-[7] flex items-center justify-center" style={{ width: 2 * R + 30, height: 2 * R + 30, borderRadius: 999, background: "rgba(255,248,231,.12)", border: "1px solid rgba(255,248,231,.3)", touchAction: "none" }}
        onPointerDown={(e) => { const r = e.currentTarget.getBoundingClientRect(); joy.current = { id: e.pointerId, x: r.left + r.width / 2, y: r.top + r.height / 2 }; e.currentTarget.setPointerCapture(e.pointerId); }}
        onPointerMove={(e) => {
          const j = joy.current; if (!j || j.id !== e.pointerId) return;
          let dx = e.clientX - j.x, dy = e.clientY - j.y; const l = Math.hypot(dx, dy);
          if (l > R) { dx *= R / l; dy *= R / l; }
          input.joystick.x = dx / R; input.joystick.y = -dy / R;
          if (knob.current) knob.current.style.transform = `translate(${dx}px, ${dy}px)`;
        }}
        onPointerUp={() => { joy.current = null; input.joystick.x = input.joystick.y = 0; if (knob.current) knob.current.style.transform = ""; }}>
        <div ref={knob} style={{ width: 54, height: 54, borderRadius: 999, background: "rgba(255,248,231,.55)", pointerEvents: "none" }} />
      </div>
      {focus && (
        <button className="absolute bottom-10 right-8 z-[8] flex items-center justify-center" style={{ width: 76, height: 76, borderRadius: 999, background: "#D4A017", color: "#0B1D3A", fontWeight: 700, fontSize: 24, border: 0 }}
          onClick={() => { interactions.trigger(); }} aria-label={focus.label}>E</button>
      )}
    </>
  );
}
