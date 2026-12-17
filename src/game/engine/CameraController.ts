import * as THREE from "three";

/** Caméra à la première personne : lacet / tangage (ordre YXZ), balancement de la tête à la marche. */
export class CameraController {
  yaw = 0;
  pitch = 0;
  private bob = 0;
  private euler = new THREE.Euler(0, 0, 0, "YXZ");
  eyeHeight = 1.65;

  look(dx: number, dy: number) {
    this.yaw -= dx;
    this.pitch = THREE.MathUtils.clamp(this.pitch - dy, -1.35, 1.35);
  }

  apply(camera: THREE.Camera, pos: { x: number; z: number }, speed: number, dt: number) {
    this.bob += dt * speed * 1.9;
    const bobY = speed > 0.2 ? Math.sin(this.bob * 2) * 0.045 : 0;
    camera.position.set(pos.x, this.eyeHeight + bobY, pos.z);
    this.euler.set(this.pitch, this.yaw, 0);
    camera.quaternion.setFromEuler(this.euler);
  }
}

export const cameraController = new CameraController();

/** Pose du joueur partagée (minimap, interactions) — mutée sans allocation */
export const playerPose = { x: 0, z: 14, yaw: 0 };
