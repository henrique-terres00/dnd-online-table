// Áudio procedural (WebAudio): efeitos + trilhas ambientes. Nenhum arquivo externo.
import type { Track } from '@dnd/shared';

class AudioEngine {
  ctx: AudioContext | null = null;
  master!: GainNode;
  sfxGain!: GainNode;
  musicGain!: GainNode;
  muted = localStorage.getItem('md_muted') === '1';
  private trackTimer: number | null = null;
  private trackNodes: OscillatorNode[] = [];
  private currentTrack: Track | '' = '';
  private noiseBuf: AudioBuffer | null = null;

  private ensure(): AudioContext | null {
    if (!this.ctx) {
      try {
        this.ctx = new AudioContext();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : 1;
        this.master.connect(this.ctx.destination);
        this.sfxGain = this.ctx.createGain();
        this.sfxGain.gain.value = 0.9;
        this.sfxGain.connect(this.master);
        this.musicGain = this.ctx.createGain();
        this.musicGain.gain.value = 0.32;
        this.musicGain.connect(this.master);
      } catch { return null; }
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    return this.ctx;
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    localStorage.setItem('md_muted', this.muted ? '1' : '0');
    if (this.ctx) this.master.gain.setTargetAtTime(this.muted ? 0 : 1, this.ctx.currentTime, 0.05);
    return this.muted;
  }

  private noise(): AudioBuffer {
    const ctx = this.ctx!;
    if (!this.noiseBuf) {
      this.noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    return this.noiseBuf;
  }

  private tone(o: { f: number; f2?: number; t?: string; at?: number; dur: number; vol: number }) {
    const ctx = this.ensure(); if (!ctx) return;
    const t = ctx.currentTime + (o.at ?? 0);
    const osc = ctx.createOscillator();
    osc.type = (o.t ?? 'sine') as OscillatorType;
    osc.frequency.setValueAtTime(o.f, t);
    if (o.f2) osc.frequency.exponentialRampToValueAtTime(o.f2, t + o.dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(o.vol, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + o.dur);
    osc.connect(g).connect(this.sfxGain);
    osc.start(t); osc.stop(t + o.dur + 0.05);
  }

  private noiseHit(o: { at?: number; dur: number; vol: number; freq: number; q?: number; type?: BiquadFilterType }) {
    const ctx = this.ensure(); if (!ctx) return;
    const t = ctx.currentTime + (o.at ?? 0);
    const src = ctx.createBufferSource();
    src.buffer = this.noise();
    const f = ctx.createBiquadFilter();
    f.type = o.type ?? 'bandpass';
    f.frequency.value = o.freq;
    f.Q.value = o.q ?? 1;
    const g = ctx.createGain();
    g.gain.setValueAtTime(o.vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + o.dur);
    src.connect(f).connect(g).connect(this.sfxGain);
    src.start(t, Math.random() * 0.4); src.stop(t + o.dur + 0.05);
  }

  play(kind: string) {
    switch (kind) {
      case 'dice':
        [0, 70, 150, 240].forEach((at, i) => this.noiseHit({ at: at / 1000, dur: 0.05, vol: 0.16 - i * 0.03, freq: 2400 - i * 500, q: 6 }));
        break;
      case 'diceSettle':
        this.noiseHit({ dur: 0.08, vol: 0.22, freq: 1800, q: 5 });
        this.tone({ f: 660, dur: 0.1, vol: 0.06, t: 'triangle' });
        break;
      case 'critico':
        [523, 659, 784, 1046].forEach((f, i) => this.tone({ f, at: i * 0.07, dur: 0.25, vol: 0.16, t: 'triangle' }));
        this.noiseHit({ at: 0.28, dur: 0.3, vol: 0.12, freq: 4000, q: 2 });
        break;
      case 'falha':
        this.tone({ f: 180, f2: 90, dur: 0.5, vol: 0.14, t: 'sawtooth' });
        break;
      case 'golpe':
        this.noiseHit({ dur: 0.15, vol: 0.3, freq: 300, q: 1 });
        this.tone({ f: 120, f2: 60, dur: 0.18, vol: 0.2, t: 'square' });
        break;
      case 'erro':
        this.noiseHit({ dur: 0.25, vol: 0.1, freq: 900, q: 0.7 });
        break;
      case 'cura':
        [440, 554, 659].forEach((f, i) => this.tone({ f, at: i * 0.09, dur: 0.4, vol: 0.1, t: 'sine' }));
        break;
      case 'nivel':
        [392, 523, 659, 784, 1046].forEach((f, i) => this.tone({ f, at: i * 0.11, dur: 0.5, vol: 0.15, t: 'triangle' }));
        break;
      case 'morte':
        [330, 311, 294, 233].forEach((f, i) => this.tone({ f, at: i * 0.22, dur: 0.6, vol: 0.12, t: 'sine' }));
        break;
      case 'porta':
        this.tone({ f: 80, f2: 140, dur: 0.5, vol: 0.1, t: 'sawtooth' });
        this.noiseHit({ at: 0.3, dur: 0.2, vol: 0.12, freq: 500 });
        break;
      case 'ping':
        this.tone({ f: 880, f2: 660, dur: 0.25, vol: 0.14, t: 'sine' });
        this.tone({ f: 1760, dur: 0.15, vol: 0.05, t: 'sine' });
        break;
      case 'click':
        this.tone({ f: 320, dur: 0.04, vol: 0.07, t: 'square' });
        break;
      case 'moeda':
        this.tone({ f: 1567, dur: 0.1, vol: 0.08, t: 'triangle' });
        this.tone({ f: 2093, at: 0.06, dur: 0.15, vol: 0.08, t: 'triangle' });
        break;
      case 'fogo':
        this.noiseHit({ dur: 0.5, vol: 0.15, freq: 800, q: 0.5 });
        break;
    }
  }

  // ---------- música ambiente ----------
  private drone(freq: number, vol = 0.05, type: OscillatorType = 'sawtooth', lfoRate = 0.07) {
    const ctx = this.ctx!;
    const g = ctx.createGain();
    g.gain.value = vol;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 320;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = lfoRate;
    const lg = ctx.createGain();
    lg.gain.value = 120;
    lfo.connect(lg).connect(f.frequency);
    for (const det of [0, 7]) {
      const o = ctx.createOscillator();
      o.type = type;
      o.frequency.value = freq;
      o.detune.value = det;
      o.connect(f);
      o.start();
      this.trackNodes.push(o);
    }
    lfo.start();
    this.trackNodes.push(lfo);
    f.connect(g).connect(this.musicGain);
  }

  private kick(at: number, vol = 0.5) {
    const ctx = this.ctx!;
    const t = ctx.currentTime + at;
    const o = ctx.createOscillator();
    o.frequency.setValueAtTime(150, t);
    o.frequency.exponentialRampToValueAtTime(40, t + 0.12);
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol * 0.5, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
    o.connect(g).connect(this.musicGain);
    o.start(t); o.stop(t + 0.3);
  }

  private pluck(at: number, f: number, vol = 0.16) {
    const ctx = this.ctx!;
    const t = ctx.currentTime + at;
    const o = ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.value = f;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.7);
    o.connect(g).connect(this.musicGain);
    o.start(t); o.stop(t + 0.8);
  }

  setTrack(track: Track | '') {
    if (track === this.currentTrack) return;
    this.currentTrack = track;
    this.stopTrack();
    const ctx = this.ensure(); if (!ctx) return;
    if (track === 'silencio' || track === '') return;

    if (track === 'exploracao') this.drone(55, 0.06);
    else if (track === 'combate') {
      this.drone(49, 0.075, 'sawtooth', 0.12);
      let step = 0;
      const loop = () => {
        const s = step++ % 8;
        this.kick(0, s === 0 ? 0.7 : 0.45);
        if (s === 3 || s === 6) this.noiseHit({ dur: 0.12, vol: 0.08, freq: 2000 });
        if (s === 4) this.kick(0.13, 0.4);
      };
      loop();
      this.trackTimer = window.setInterval(loop, 460);
    } else if (track === 'chefe') {
      this.drone(41, 0.09, 'sawtooth', 0.05);
      this.drone(43.6, 0.05, 'square', 0.09);
      let step = 0;
      const loop = () => {
        const s = step++ % 8;
        this.kick(0, 0.75);
        if (s === 4) this.kick(0.16, 0.5);
        if (s === 6) this.tone({ f: 110, dur: 0.3, vol: 0.06, t: 'sawtooth' });
      };
      loop();
      this.trackTimer = window.setInterval(loop, 430);
    } else if (track === 'taverna') {
      this.drone(110, 0.03, 'triangle', 0.1);
      const scale = [220, 261.6, 293.7, 329.6, 392, 440];
      const melody = [0, 2, 4, 3, 5, 4, 2, 1, 0, 2, 3, 4, 4, 3, 2, 0];
      let step = 0;
      const loop = () => {
        const n = melody[step % melody.length];
        this.pluck(0, scale[n]);
        if (step % 4 === 0) this.pluck(0, scale[n] / 2, 0.1);
        if (Math.random() < 0.2) this.pluck(0.24, scale[(n + 2) % scale.length], 0.08);
        step++;
      };
      loop();
      this.trackTimer = window.setInterval(loop, 480);
    } else if (track === 'misterio') {
      this.drone(220, 0.025, 'sine', 0.05);
      this.drone(233, 0.02, 'sine', 0.03);
      let step = 0;
      const loop = () => {
        if (step++ % 3 === 0) this.pluck(0, [880, 932, 987, 830][Math.floor(Math.random() * 4)], 0.04);
      };
      loop();
      this.trackTimer = window.setInterval(loop, 900);
    }
  }

  stopTrack() {
    if (this.trackTimer) { clearInterval(this.trackTimer); this.trackTimer = null; }
    for (const o of this.trackNodes) { try { o.stop(); } catch { /* ok */ } try { o.disconnect(); } catch { /* ok */ } }
    this.trackNodes = [];
    this.currentTrack = '';
  }
}

export const audio = new AudioEngine();
