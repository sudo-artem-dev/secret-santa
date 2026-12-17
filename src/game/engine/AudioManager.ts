"use client";
/**
 * Ambiance sonore synthétisée avec la Web Audio API (aucun fichier à charger) :
 * vent d'hiver, carillon de clochettes à l'interaction, pas dans la neige.
 */
class AudioManager {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private wind: AudioBufferSourceNode | null = null;
  private stepT = 0;
  muted = false;

  start() {
    if (this.ctx) { void this.ctx.resume(); return; }
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    this.ctx = new Ctx();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.6;
    this.master.connect(this.ctx.destination);
    // vent : bruit filtré + modulation lente
    const len = this.ctx.sampleRate * 3;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.5; }
    this.wind = this.ctx.createBufferSource();
    this.wind.buffer = buf; this.wind.loop = true;
    const f = this.ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 500;
    const g = this.ctx.createGain(); g.gain.value = 0.25;
    const lfo = this.ctx.createOscillator(); lfo.frequency.value = 0.08;
    const lg = this.ctx.createGain(); lg.gain.value = 0.15;
    lfo.connect(lg).connect(g.gain); lfo.start();
    this.wind.connect(f).connect(g).connect(this.master);
    this.wind.start();
  }

  setMuted(m: boolean) {
    this.muted = m;
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(m ? 0 : 0.6, this.ctx.currentTime, 0.1);
  }

  /** Petit carillon (interaction, ouverture d'interface) */
  bells(up = true) {
    if (!this.ctx || !this.master) return;
    const notes = up ? [1318.5, 1568, 2093] : [2093, 1568, 1318.5];
    notes.forEach((freq, i) => {
      const t = this.ctx!.currentTime + i * 0.07;
      const o = this.ctx!.createOscillator(), g = this.ctx!.createGain();
      o.type = "sine"; o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.18, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
      o.connect(g).connect(this.master!); o.start(t); o.stop(t + 0.65);
    });
  }

  /** Pas dans la neige, appelé à chaque image avec la vitesse du joueur */
  step(dt: number, speed: number) {
    if (!this.ctx || !this.master || speed < 0.5) return;
    this.stepT += dt * speed;
    if (this.stepT < 2.1) return;
    this.stepT = 0;
    const len = Math.floor(this.ctx.sampleRate * 0.09);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2;
    const s = this.ctx.createBufferSource(); s.buffer = buf;
    const f = this.ctx.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 900 + Math.random() * 300;
    const g = this.ctx.createGain(); g.gain.value = 0.35;
    s.connect(f).connect(g).connect(this.master); s.start();
  }

  stop() { void this.ctx?.close(); this.ctx = null; this.master = null; this.wind = null; }
}

export const audio = new AudioManager();
