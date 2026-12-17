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

  private tone(freq: number, t: number, dur: number, type: OscillatorType = "sine", vol = 0.15) {
    if (!this.ctx || !this.master) return;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.master); o.start(t); o.stop(t + dur + 0.05);
  }

  /** Boîte à musique : « Vive le vent » (mélodie traditionnelle, domaine public), en boucle tant que la radio est allumée */
  private music: number | null = null;
  private playTune() {
    if (!this.ctx) return;
    const E = 659.3, G = 784, C = 523.3, D = 587.3, F = 698.5;
    const seq: [number, number][] = [[E,1],[E,1],[E,2],[E,1],[E,1],[E,2],[E,1],[G,1],[C,1.5],[D,.5],[E,4],[F,1],[F,1],[F,1.5],[F,.5],[F,1],[E,1],[E,1],[E,.5],[E,.5],[E,1],[D,1],[D,1],[E,1],[D,2],[G,2]];
    const beat = 0.22; let t = this.ctx.currentTime + 0.05;
    for (const [f, d] of seq) { this.tone(f, t, d * beat * 1.6, "triangle", 0.09); this.tone(f * 2, t, d * beat, "sine", 0.03); t += d * beat; }
    return (t - this.ctx.currentTime) * 1000;
  }

  toggle(key: string, on: boolean) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (key === "radio") {
      if (on) { const loop = () => { const ms = this.playTune(); this.music = window.setTimeout(loop, (ms ?? 6000) + 400); }; loop(); }
      else if (this.music) { clearTimeout(this.music); this.music = null; }
      return;
    }
    // interrupteur + petit carillon montant ou descendant
    this.tone(on ? 1800 : 1200, t, 0.05, "square", 0.05);
    if (key === "sapin") this.bells(on);
    else this.tone(on ? 880 : 660, t + 0.06, 0.35, "sine", 0.1);
  }

  fx(key: string) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (key === "train") { [523, 659, 784].forEach((f) => { this.tone(f, t, 0.9, "sawtooth", 0.035); this.tone(f * 1.01, t + 0.95, 0.6, "sawtooth", 0.03); }); }
    else if (key === "renne") { [1568, 1976, 2349, 1976].forEach((f, i) => this.tone(f, t + i * 0.09, 0.25, "sine", 0.08)); }
    else if (key === "cadeau") { [392, 523, 659, 784, 1047].forEach((f, i) => this.tone(f, t + i * 0.06, 0.3, "triangle", 0.1)); }
    else this.bells();
  }

  stop() {
    if (this.music) { clearTimeout(this.music); this.music = null; } void this.ctx?.close(); this.ctx = null; this.master = null; this.wind = null; }
}

export const audio = new AudioManager();
