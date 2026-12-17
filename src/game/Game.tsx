"use client";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { PerformanceMonitor } from "@react-three/drei";
import { gameState, useGameState } from "./engine/GameState";
import { input } from "./engine/InputManager";
import { audio } from "./engine/AudioManager";
import { interactions } from "./engine/InteractionManager";
import { portals } from "./engine/PortalManager";
import { QUALITY, detectQuality } from "./engine/QualityManager";
import { preloadExterior } from "./engine/AssetLoader";
import { PlayerController } from "./engine/PlayerController";
import { playerPose, cameraController } from "./engine/CameraController";
import { World, registerColliders } from "./world/World";
import { BUILDINGS, SPAWN, buildInteractables, buildingZone } from "./world/layout";
import type { WorldData } from "./world/types";
import { LoadingScreen, Mission, Minimap, Prompt, ZoneBanner, GameToast, TopRight, PauseMenu, PanelHost, TouchControls, lockPointer } from "./ui/Hud";

preloadExterior();

/**
 * Point d'entrée du jeu : monte le moteur (entrées, collisions, interactions, zones, audio, qualité),
 * la scène R3F et l'interface (HUD + écrans des bornes).
 */
export default function Game({ data }: { data: WorldData }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const canvas = () => canvasRef.current;
  const [touch] = useState(() => typeof window !== "undefined" && matchMedia("(pointer: coarse)").matches);
  const quality = useGameState((s) => s.quality);
  const panel = useGameState((s) => s.panel);
  const paused = useGameState((s) => s.paused);
  const started = useGameState((s) => s.started);
  const [visible, setVisible] = useState(true);
  const spawn = useMemo(() => SPAWN, []);

  // Données du monde → objets interactifs (recalculés quand le serveur renvoie un nouvel état)
  useEffect(() => { interactions.setItems(buildInteractables(data)); }, [data]);

  useEffect(() => {
    gameState.set({ quality: detectQuality() });
    portals.setZones(BUILDINGS.map(buildingZone));
    registerColliders(0);
    input.attach(document.body);
    document.documentElement.classList.add("in-game");
    // outil de test en développement uniquement (positionner le joueur depuis la console)
    if (process.env.NODE_ENV !== "production") {
      Object.assign(window, { __sss: { gameState, playerPose, cameraController, input } });
    }
    input.onInteract = () => { interactions.trigger(); };
    const onLock = () => {
      const locked = document.pointerLockElement === canvasRef.current;
      const s = gameState.get();
      gameState.set({ locked });
      if (!locked && s.started && !s.panel && !touch) gameState.set({ paused: true });
      if (!locked) input.clear();
    };
    const onVis = () => setVisible(document.visibilityState === "visible");
    document.addEventListener("pointerlockchange", onLock);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      input.detach(); audio.stop();
      document.documentElement.classList.remove("in-game");
      document.removeEventListener("pointerlockchange", onLock);
      document.removeEventListener("visibilitychange", onVis);
      gameState.set({ started: false, paused: false, panel: null, focus: null, zone: null });
    };
  }, [touch]);

  // Interface ouverte : on libère la souris et on suspend les déplacements
  useEffect(() => {
    if (panel) { input.clear(); if (document.pointerLockElement) document.exitPointerLock(); }
  }, [panel]);

  const enter = () => {
    audio.start();
    gameState.set({ started: true, paused: false });
    lockPointer(canvas());
  };

  const Qs = QUALITY[quality];
  // Rendu suspendu quand une interface est ouverte, en pause ou onglet masqué
  const frameloop = visible && !panel && !paused ? "always" : "never";

  return (
    <div className="fixed inset-0 select-none overflow-hidden" style={{ background: "#0B1D3A" }}>
      <Canvas
        shadows={Qs.shadows}
        dpr={Qs.dpr}
        frameloop={frameloop}
        camera={{ fov: 70, near: 0.1, far: 160, position: [SPAWN.x, 1.65, SPAWN.z] }}
        gl={{ antialias: quality === "haute", powerPreference: "high-performance", alpha: true }}
        onCreated={({ gl }) => { canvasRef.current = gl.domElement; }}
        onClick={() => { const s = gameState.get(); if (s.started && !s.panel && !s.locked) { gameState.set({ paused: false }); lockPointer(canvas()); } }}
      >
        <PerformanceMonitor onDecline={() => { if (!localStorage.getItem("sss:quality")) gameState.set({ quality: "basse" }); }} />
        <Suspense fallback={null}>
          <World data={data} />
        </Suspense>
        <PlayerController spawn={spawn} />
      </Canvas>

      <div className="pointer-events-none absolute inset-0">
        <ZoneBanner />
        <GameToast />
        <Prompt touch={touch} />
        {started && <Mission data={data} />}
        {started && <Minimap data={data} />}
      </div>
      <TopRight canvas={canvas} />
      {touch && <TouchControls />}
      <PanelHost data={data} canvas={canvas} />
      <PauseMenu canvas={canvas} />
      <LoadingScreen onEnter={enter} userName={data.user.name} />
    </div>
  );
}
