import { WeaponId } from './types';

class ArenaAudio {
  private ctx: AudioContext | null = null;
  private muted = false;
  private masterVolume = 0.75;
  private sfxVolume = 0.85;
  private masterGain: GainNode | null = null;
  private lastFootstep = 0;
  private lastSiren = 0;
  private lastScreech = 0;
  private lastEngine = 0;

  private getEffectiveGain(): number {
    if (this.muted) return 0;
    return Math.max(0, Math.min(1, this.masterVolume)) * Math.max(0, Math.min(1, this.sfxVolume)) * 0.62;
  }

  private applyGain() {
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.getEffectiveGain(), this.ctx.currentTime, 0.03);
    }
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    this.applyGain();
  }

  public setVolumes(master: number, sfx: number) {
    this.masterVolume = Number.isFinite(master) ? Math.max(0, Math.min(1, master)) : 0.75;
    this.sfxVolume = Number.isFinite(sfx) ? Math.max(0, Math.min(1, sfx)) : 0.85;
    this.applyGain();
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || this.masterVolume <= 0 || this.sfxVolume <= 0) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.getEffectiveGain();
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock() {
    this.ensureContext();
  }

  public playWeaponFire(weapon: WeaponId, volumeScale = 1) {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const pitchJitter = 0.94 + Math.random() * 0.12;

    if (weapon === 'machete') {
      // Sharp air whoosh
      this.noiseBurst(now, 0.11, 1400 * pitchJitter, 500, 0.22 * volumeScale);
      return;
    }

    if (weapon === 'grenade') {
      // Launcher thump
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(190 * pitchJitter, now);
      osc.frequency.exponentialRampToValueAtTime(55, now + 0.14);
      g.gain.setValueAtTime(0.32 * volumeScale, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.connect(g).connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.16);
      return;
    }

    const freq = weapon === 'sniper' ? 140 : weapon === 'rifle' ? 210 : 250;
    const dur = weapon === 'sniper' ? 0.24 : weapon === 'rifle' ? 0.09 : 0.12;

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = weapon === 'sniper' ? 'sawtooth' : 'square';
    osc.frequency.setValueAtTime(freq * pitchJitter, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + dur);
    g.gain.setValueAtTime((weapon === 'sniper' ? 0.34 : 0.22) * volumeScale, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(g).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + dur + 0.01);

    this.noiseBurst(now, dur * 0.85, weapon === 'sniper' ? 2400 : 1800, 320, 0.24 * volumeScale);
  }

  public playHitMarker(isKill: boolean) {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(isKill ? 920 : 680, now);
    osc.frequency.exponentialRampToValueAtTime(isKill ? 1320 : 420, now + (isKill ? 0.14 : 0.06));
    g.gain.setValueAtTime(isKill ? 0.28 : 0.16, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + (isKill ? 0.15 : 0.07));
    osc.connect(g).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  public playPlayerHurt() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(115, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.18);
    g.gain.setValueAtTime(0.36, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(g).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.21);
  }

  public playExplosion() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(98, now);
    osc.frequency.exponentialRampToValueAtTime(22, now + 0.48);
    g.gain.setValueAtTime(0.55, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
    osc.connect(g).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.52);

    this.noiseBurst(now, 0.45, 700, 90, 0.45);
  }

  public playPickup(tone: 'loot' | 'intel' | 'heal') {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const notes = tone === 'intel' ? [587, 880, 1174] : tone === 'heal' ? [440, 660] : [523, 659];
    notes.forEach((f, idx) => {
      if (!this.masterGain) return;
      const t = now + idx * 0.055;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.16, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      osc.connect(g).connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.13);
    });
  }

  public playDash() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    this.noiseBurst(ctx.currentTime, 0.12, 900, 320, 0.18);
  }

  public playJump() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.11);
    g.gain.setValueAtTime(0.16, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(g).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  public playLand() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    this.noiseBurst(ctx.currentTime, 0.08, 280, 90, 0.14);
  }

  public playReload() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.setValueAtTime(620, now + 0.06);
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(g).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  public playWeaponSwitch() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(310, now);
    osc.frequency.exponentialRampToValueAtTime(460, now + 0.05);
    g.gain.setValueAtTime(0.1, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(g).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  public playDryFire() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    this.noiseBurst(ctx.currentTime, 0.03, 1800, 900, 0.1);
  }

  public playFootstep(isSprinting: boolean) {
    const nowMs = performance.now();
    const minGap = isSprinting ? 240 : 370;
    if (nowMs - this.lastFootstep < minGap) return;
    this.lastFootstep = nowMs;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    this.noiseBurst(ctx.currentTime, 0.04, 340 + Math.random() * 80, 120, isSprinting ? 0.075 : 0.045);
  }

  public playWarningBeep() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(480, now);
    osc.frequency.setValueAtTime(360, now + 0.08);
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(g).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  public playVictory(isEscape: boolean) {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const seq = isEscape ? [392, 493, 587, 784, 987] : [440, 554, 659, 880];
    seq.forEach((f, idx) => {
      if (!this.masterGain) return;
      const t = now + idx * 0.09;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.22, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
      osc.connect(g).connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.36);
    });
  }

  private noiseBurst(startTime: number, duration: number, startFreq: number, endFreq: number, volume: number) {
    if (!this.ctx || !this.masterGain) return;
    const sampleRate = this.ctx.sampleRate;
    const length = Math.max(1, Math.floor(sampleRate * duration));
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(startFreq, startTime);
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), startTime + duration);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(volume, startTime);
    g.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

    src.connect(filter).connect(g).connect(this.masterGain);
    src.start(startTime);
    src.stop(startTime + duration + 0.01);
  }

  public playDoorSlam() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.11);
    g.gain.setValueAtTime(0.28, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(g).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.13);
    this.noiseBurst(now, 0.06, 480, 120, 0.14);
  }

  public playCashPickup() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    [880, 1175].forEach((freq, idx) => {
      if (!this.masterGain) return;
      const t = now + idx * 0.045;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.18, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc.connect(g).connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.15);
    });
  }

  public playTireScreech() {
    const nowMs = performance.now();
    if (nowMs - this.lastScreech < 170) return;
    this.lastScreech = nowMs;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    this.noiseBurst(ctx.currentTime, 0.15, 2200, 1450, 0.11);
  }

  public playSirenPulse() {
    const nowMs = performance.now();
    if (nowMs - this.lastSiren < 950) return;
    this.lastSiren = nowMs;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.linearRampToValueAtTime(920, now + 0.35);
    osc.frequency.linearRampToValueAtTime(620, now + 0.72);
    g.gain.setValueAtTime(0.09, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.75);
    osc.connect(g).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.76);
  }

  public playEnginePulse(speedNorm: number) {
    const nowMs = performance.now();
    const gap = Math.max(95, 210 - speedNorm * 110);
    if (nowMs - this.lastEngine < gap) return;
    this.lastEngine = nowMs;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(52 + speedNorm * 68, now);
    g.gain.setValueAtTime(0.045 + speedNorm * 0.03, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(g).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  public playDialogChime() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(540, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.09);
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(g).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  public playGancho(electric = false) {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = electric ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(electric ? 1180 : 880, now + 0.14);
    g.gain.setValueAtTime(0.24, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(g).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.17);
    this.noiseBurst(now, 0.11, 2200, 900, 0.15);
  }

  public playAlarmSiren() {
    const nowMs = performance.now();
    if (nowMs - this.lastSiren < 900) return;
    this.lastSiren = nowMs;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(580, now);
    osc.frequency.linearRampToValueAtTime(980, now + 0.25);
    osc.frequency.linearRampToValueAtTime(580, now + 0.55);
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
    osc.connect(g).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.6);
  }

  public playGlassBreak() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    this.noiseBurst(now, 0.16, 4600, 2200, 0.26);
    this.noiseBurst(now + 0.04, 0.14, 3800, 1800, 0.18);
  }

  public playWoodChop() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    this.noiseBurst(now, 0.09, 640, 180, 0.24);
  }

  public playCarHorn() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    [392, 493.88].forEach((freq) => {
      if (!this.masterGain) return;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(0.12, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      osc.connect(g).connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.28);
    });
  }

  public playSplash() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    this.noiseBurst(ctx.currentTime, 0.16, 1100, 320, 0.14);
  }

  public playSwitchClick(on = true) {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(on ? 720 : 480, now);
    g.gain.setValueAtTime(0.1, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(g).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.06);
  }
}

export const arenaAudio = new ArenaAudio();
