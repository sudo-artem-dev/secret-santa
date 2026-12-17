"use client";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { input } from "./InputManager";
import { cameraController, playerPose } from "./CameraController";
import { collisions } from "./CollisionManager";
import { interactions } from "./InteractionManager";
import { portals } from "./PortalManager";
import { gameState } from "./GameState";
import { audio } from "./AudioManager";

const WALK = 4.2, RUN = 7, RADIUS = 0.35;
const vel = { x: 0, z: 0 };

/** Déplacements du joueur : vitesse lissée, collisions, caméra, puis interactions et zones */
export function PlayerController({ spawn }: { spawn: { x: number; z: number; yaw: number } }) {
  const camera = useThree((s) => s.camera);
  useEffect(() => {
    playerPose.x = spawn.x; playerPose.z = spawn.z;
    cameraController.yaw = spawn.yaw; cameraController.pitch = -0.05;
  }, [spawn]);

  // développement : ?shot=x,z,yaw,pitch[,toggles] place le joueur pour des captures automatisées
  const shot = useRef(process.env.NODE_ENV !== "production" && typeof location !== "undefined" ? new URLSearchParams(location.search).get("shot") : null);
  const frames = useRef(0);
  useFrame((_, rawDt) => {
    if (shot.current && ++frames.current <= 3) {
      const [x, z, yaw, pitch] = shot.current.split(",");
      gameState.set({ started: true });
      playerPose.x = +x; playerPose.z = +z; cameraController.yaw = +yaw; cameraController.pitch = +pitch;
    }
    const dt = Math.min(rawDt, 0.05);
    const can = gameState.canMove;
    const look = input.consumeLook();
    if (can) cameraController.look(look.x, look.y);
    const mv = can ? input.move : { x: 0, y: 0 };
    const speed = input.running ? RUN : WALK;
    const yaw = cameraController.yaw, sin = Math.sin(yaw), cos = Math.cos(yaw);
    // avant = -z local, droite = +x local
    const tx = (mv.x * cos - mv.y * sin) * speed, tz = (-mv.x * sin - mv.y * cos) * speed;
    const k = 1 - Math.exp(-dt * 12);
    vel.x += (tx - vel.x) * k; vel.z += (tz - vel.z) * k;
    playerPose.x += vel.x * dt; playerPose.z += vel.z * dt;
    collisions.resolve(playerPose, RADIUS);
    playerPose.yaw = yaw;
    const v = Math.hypot(vel.x, vel.z);
    cameraController.apply(camera, playerPose, v, dt);
    audio.step(dt, v);
    interactions.update();
    portals.update();
  });
  return null;
}
