"use client";
/**
 * Entrées du joueur : clavier (event.code → ZQSD en AZERTY = WASD en QWERTY), souris avec Pointer Lock,
 * joystick virtuel + glisser sur mobile. Aucune allocation dans la boucle de jeu.
 */
const FWD = ["KeyW", "ArrowUp"], BACK = ["KeyS", "ArrowDown"], LEFT = ["KeyA", "ArrowLeft"], RIGHT = ["KeyD", "ArrowRight"];
const MAX_MOUSE_JUMP = 250;

export class InputManager {
  keys = new Set<string>();
  joystick = { x: 0, y: 0 };
  private look = { x: 0, y: 0 };
  private _move = { x: 0, y: 0 };
  private _look = { x: 0, y: 0 };
  sensitivity = 0.0022;
  onInteract = () => {};
  private cleanup: (() => void)[] = [];

  attach(target: HTMLElement) {
    void target;
    const kd = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA")) return;
      this.keys.add(e.code);
      if (e.code === "KeyE" && !e.repeat) this.onInteract();
    };
    const ku = (e: KeyboardEvent) => this.keys.delete(e.code);
    const blur = () => this.keys.clear();
    // Souris verrouillée (Pointer Lock) OU, en secours si le navigateur refuse le verrou, glisser avec le clic gauche
    let drag = false;
    const md = (e: MouseEvent) => { if (e.button === 0 && (e.target as HTMLElement)?.tagName === "CANVAS") drag = true; };
    const mu = () => { drag = false; };
    const mm = (e: MouseEvent) => {
      if (!document.pointerLockElement && !drag) return;
      if (Math.abs(e.movementX) > MAX_MOUSE_JUMP || Math.abs(e.movementY) > MAX_MOUSE_JUMP) return;
      this.look.x += e.movementX; this.look.y += e.movementY;
    };
    window.addEventListener("keydown", kd);
    window.addEventListener("keyup", ku);
    window.addEventListener("blur", blur);
    document.addEventListener("mousemove", mm);
    document.addEventListener("mousedown", md);
    document.addEventListener("mouseup", mu);
    this.cleanup.push(() => { document.removeEventListener("mousedown", md); document.removeEventListener("mouseup", mu); window.removeEventListener("keydown", kd); window.removeEventListener("keyup", ku); window.removeEventListener("blur", blur); document.removeEventListener("mousemove", mm); });
  }

  /** Regard tactile (glisser sur la moitié droite de l'écran) */
  addLook(dx: number, dy: number) { this.look.x += dx * 2.2; this.look.y += dy * 2.2; }

  get move() {
    const has = (c: string[]) => c.some((k) => this.keys.has(k));
    let x = this.joystick.x + (has(RIGHT) ? 1 : 0) - (has(LEFT) ? 1 : 0);
    let y = this.joystick.y + (has(FWD) ? 1 : 0) - (has(BACK) ? 1 : 0);
    const l = Math.hypot(x, y);
    if (l > 1) { x /= l; y /= l; }
    this._move.x = x; this._move.y = y;
    return this._move;
  }
  get running() { return this.keys.has("ShiftLeft") || this.keys.has("ShiftRight"); }

  consumeLook() {
    this._look.x = this.look.x * this.sensitivity; this._look.y = this.look.y * this.sensitivity;
    this.look.x = 0; this.look.y = 0;
    return this._look;
  }
  clear() { this.keys.clear(); this.joystick.x = this.joystick.y = 0; this.look.x = this.look.y = 0; }
  detach() { this.cleanup.forEach((f) => f()); this.cleanup = []; }
}

export const input = new InputManager();
