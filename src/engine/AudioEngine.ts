import { computeDopplerSpatial } from '../core/doppler';
import type { EngineProfileId, WeatherId } from '../types/game';
import type { ActiveVehicle } from './CarSpawner';

interface EngineVoice {
  osc1: OscillatorNode;
  osc2: OscillatorNode;
  filter: BiquadFilterNode;
  gain: GainNode;
  panner: StereoPannerNode;
  baseFreq: number;
  harmonicRatio: number;
}

const PROFILE_CONFIG: Record<
  EngineProfileId,
  { wave1: OscillatorType; wave2: OscillatorType; baseFreq: number; harmonicRatio: number; filterHz: number; level: number }
> = {
  ev: { wave1: 'sine', wave2: 'triangle', baseFreq: 210, harmonicRatio: 2.02, filterHz: 1400, level: 0.055 },
  inline4: { wave1: 'sawtooth', wave2: 'triangle', baseFreq: 78, harmonicRatio: 1.5, filterHz: 480, level: 0.075 },
  boxer_rally: { wave1: 'sawtooth', wave2: 'square', baseFreq: 68, harmonicRatio: 1.48, filterHz: 540, level: 0.085 },
  inline6_jdm: { wave1: 'sawtooth', wave2: 'triangle', baseFreq: 105, harmonicRatio: 1.5, filterHz: 780, level: 0.08 },
  v8_muscle: { wave1: 'sawtooth', wave2: 'square', baseFreq: 54, harmonicRatio: 1.25, filterHz: 380, level: 0.095 },
  v10_v12_exotic: { wave1: 'sawtooth', wave2: 'sawtooth', baseFreq: 148, harmonicRatio: 1.505, filterHz: 1280, level: 0.085 }
};

const MAX_ACTIVE_VOICES = 4;

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private ambientSource: AudioBufferSourceNode | null = null;
  private ambientFilter: BiquadFilterNode | null = null;
  private readonly voices = new Map<string, EngineVoice>();
  private muted = false;
  private masterVolume = 0.75;
  private currentWeather: WeatherId = 'daylight';

  unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.masterVolume;
      this.masterGain.connect(this.ctx.destination);
      this.initAmbientNoise();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  setVolume(volume: number, muted: boolean): void {
    this.masterVolume = Math.max(0, Math.min(1, volume));
    this.muted = muted;
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(
        this.muted ? 0 : this.masterVolume,
        this.ctx.currentTime,
        0.04
      );
    }
  }

  setWeather(weather: WeatherId): void {
    this.currentWeather = weather;
    if (!this.ctx || !this.ambientGain || !this.ambientFilter) return;
    const now = this.ctx.currentTime;
    if (weather === 'rain') {
      this.ambientFilter.frequency.setTargetAtTime(1600, now, 0.25);
      this.ambientGain.gain.setTargetAtTime(0.06, now, 0.25);
    } else if (weather === 'night') {
      this.ambientFilter.frequency.setTargetAtTime(340, now, 0.25);
      this.ambientGain.gain.setTargetAtTime(0.018, now, 0.25);
    } else {
      this.ambientFilter.frequency.setTargetAtTime(520, now, 0.25);
      this.ambientGain.gain.setTargetAtTime(0.022, now, 0.25);
    }
  }

  updateSpatialVehicles(
    vehicles: readonly ActiveVehicle[],
    cameraX: number,
    cameraZ: number
  ): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;

    // Sort closest vehicles and cap active voices
    const ranked = vehicles
      .map((v) => ({
        v,
        spatial: computeDopplerSpatial({
          carPosX: v.rig.root.position.x,
          carPosZ: v.rig.root.position.z,
          carVelX: v.direction * v.speedMps,
          carVelZ: 0,
          cameraPosX: cameraX,
          cameraPosZ: cameraZ
        })
      }))
      .filter((entry) => entry.spatial.distance < 78)
      .sort((a, b) => a.spatial.distance - b.spatial.distance)
      .slice(0, MAX_ACTIVE_VOICES);

    const activeIds = new Set(ranked.map((r) => r.v.uid));

    // Stop voices no longer in active range
    for (const [uid, voice] of this.voices.entries()) {
      if (!activeIds.has(uid)) {
        this.stopVoice(uid, voice);
      }
    }

    const now = this.ctx.currentTime;
    for (const { v, spatial } of ranked) {
      const profile: EngineProfileId = v.isObstacle
        ? 'v8_muscle'
        : v.car?.engineProfile ?? 'inline4';

      let voice = this.voices.get(v.uid);
      if (!voice) {
        voice = this.createVoice(profile);
        this.voices.set(v.uid, voice);
      }

      const speedFactor = Math.max(0.75, Math.min(1.5, v.speedMps / 22));
      const freq1 = voice.baseFreq * speedFactor * spatial.pitchRatio;
      const freq2 = freq1 * voice.harmonicRatio;
      const cfg = PROFILE_CONFIG[profile];

      voice.osc1.frequency.setTargetAtTime(freq1, now, 0.035);
      voice.osc2.frequency.setTargetAtTime(freq2, now, 0.035);
      voice.panner.pan.setTargetAtTime(spatial.pan, now, 0.035);
      voice.gain.gain.setTargetAtTime(cfg.level * spatial.gain, now, 0.045);
    }
  }

  playShutterClick(): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    // Short filtered noise burst mimicking a crisp mirrorless mechanical shutter
    const dur = 0.065;
    const buf = this.ctx.createBuffer(1, Math.floor(this.ctx.sampleRate * dur), this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      const env = Math.pow(1 - i / data.length, 2.6);
      data[i] = (Math.random() * 2 - 1) * env;
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buf;

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2400, now);
    bp.Q.value = 1.4;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.45, now);

    src.connect(bp);
    bp.connect(g);
    g.connect(this.masterGain);
    src.start(now);
    src.onended = () => {
      src.disconnect();
      bp.disconnect();
      g.disconnect();
    };
  }

  playFocusLockBeep(): void {
    this.playTone(1320, 0.045, 0.08, 'sine');
    setTimeout(() => this.playTone(1760, 0.055, 0.09, 'sine'), 55);
  }

  playRadarAlert(): void {
    this.playTone(880, 0.09, 0.14, 'triangle');
    setTimeout(() => this.playTone(1174, 0.09, 0.14, 'triangle'), 120);
    setTimeout(() => this.playTone(1568, 0.16, 0.16, 'triangle'), 240);
  }

  playDiscoveryFanfare(): void {
    this.playTone(523.25, 0.1, 0.14, 'triangle');
    setTimeout(() => this.playTone(659.25, 0.1, 0.14, 'triangle'), 95);
    setTimeout(() => this.playTone(783.99, 0.12, 0.16, 'triangle'), 190);
    setTimeout(() => this.playTone(1046.5, 0.24, 0.18, 'triangle'), 285);
  }

  private playTone(freq: number, durSec: number, peakGain: number, type: OscillatorType): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(peakGain, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, now + durSec);

    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + durSec + 0.02);
    osc.onended = () => {
      osc.disconnect();
      g.disconnect();
    };
  }

  private initAmbientNoise(): void {
    if (!this.ctx || !this.masterGain) return;
    const length = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 520;

    const gain = this.ctx.createGain();
    gain.gain.value = 0.02;

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start();

    this.ambientSource = src;
    this.ambientFilter = filter;
    this.ambientGain = gain;
    this.setWeather(this.currentWeather);
  }

  private createVoice(profile: EngineProfileId): EngineVoice {
    const ctx = this.ctx!;
    const cfg = PROFILE_CONFIG[profile];
    const now = ctx.currentTime;

    const osc1 = ctx.createOscillator();
    osc1.type = cfg.wave1;
    osc1.frequency.setValueAtTime(cfg.baseFreq, now);

    const osc2 = ctx.createOscillator();
    osc2.type = cfg.wave2;
    osc2.frequency.setValueAtTime(cfg.baseFreq * cfg.harmonicRatio, now);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cfg.filterHz, now);
    filter.Q.value = 1.6;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);

    const panner = ctx.createStereoPanner();
    panner.pan.setValueAtTime(0, now);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(panner);
    panner.connect(this.masterGain!);

    osc1.start(now);
    osc2.start(now);

    return {
      osc1,
      osc2,
      filter,
      gain,
      panner,
      baseFreq: cfg.baseFreq,
      harmonicRatio: cfg.harmonicRatio
    };
  }

  private stopVoice(uid: string, voice: EngineVoice): void {
    this.voices.delete(uid);
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    try {
      voice.gain.gain.setTargetAtTime(0.0001, now, 0.03);
      voice.osc1.stop(now + 0.12);
      voice.osc2.stop(now + 0.12);
      setTimeout(() => {
        voice.osc1.disconnect();
        voice.osc2.disconnect();
        voice.filter.disconnect();
        voice.gain.disconnect();
        voice.panner.disconnect();
      }, 160);
    } catch {
      // ignore already-stopped nodes
    }
  }

  dispose(): void {
    for (const [uid, voice] of this.voices.entries()) {
      this.stopVoice(uid, voice);
    }
    try {
      this.ambientSource?.stop();
      this.ambientSource?.disconnect();
      this.ambientFilter?.disconnect();
      this.ambientGain?.disconnect();
      this.masterGain?.disconnect();
      void this.ctx?.close();
    } catch {
      // ignore cleanup errors
    }
    this.ctx = null;
  }
}
