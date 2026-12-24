// Web Audio API Cyber/Chiptune Synthesizer + Japanese (ja-JP) SpeechSynthesis Engine

class AudioEngine {
  private ctx: AudioContext | null = null;
  private sfxEnabled = true;
  private sfxVolume = 0.45;
  private ttsEnabled = true;
  private ttsRate = 0.95;
  private bgmEnabled = false;
  private bgmTimer: number | null = null;
  private bgmStep = 0;
  private jaVoice: SpeechSynthesisVoice | null = null;

  constructor() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      const loadVoices = () => {
        const voices = window.speechSynthesis.getVoices();
        // Prefer Google 日本語 or Microsoft Haruka/Ayumi/Nanami or any ja-JP voice
        this.jaVoice =
          voices.find((v) => v.lang.toLowerCase().startsWith('ja') && /google|nanami|haruka|kyoko/i.test(v.name)) ||
          voices.find((v) => v.lang.toLowerCase().startsWith('ja')) ||
          null;
      };
      loadVoices();
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }
  }

  public configure(opts: {
    sfxEnabled?: boolean;
    sfxVolume?: number;
    ttsEnabled?: boolean;
    ttsRate?: number;
    bgmEnabled?: boolean;
  }) {
    if (opts.sfxEnabled !== undefined) this.sfxEnabled = opts.sfxEnabled;
    if (opts.sfxVolume !== undefined) this.sfxVolume = opts.sfxVolume;
    if (opts.ttsEnabled !== undefined) this.ttsEnabled = opts.ttsEnabled;
    if (opts.ttsRate !== undefined) this.ttsRate = opts.ttsRate;
    if (opts.bgmEnabled !== undefined && opts.bgmEnabled !== this.bgmEnabled) {
      this.bgmEnabled = opts.bgmEnabled;
      if (this.bgmEnabled) this.startBgm();
      else this.stopBgm();
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType = 'square',
    gainScale = 0.25,
    delay = 0,
    slideTo?: number
  ) {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    }

    const peak = Math.max(0.001, this.sfxVolume * gainScale);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playClick() {
    this.tone(880, 0.04, 'square', 0.12);
  }

  public playBlip(pitch = 620) {
    this.tone(pitch, 0.03, 'triangle', 0.09);
  }

  public playHit(combo = 1) {
    const boost = Math.min(combo, 15) * 28;
    this.tone(440 + boost, 0.08, 'square', 0.22, 0);
    this.tone(660 + boost, 0.12, 'square', 0.22, 0.06);
  }

  public playCrit() {
    this.tone(587.33, 0.07, 'sawtooth', 0.26, 0);
    this.tone(880, 0.08, 'square', 0.26, 0.05);
    this.tone(1174.66, 0.18, 'square', 0.28, 0.11);
  }

  public playDamage() {
    this.tone(190, 0.14, 'sawtooth', 0.28, 0, 75);
    this.tone(130, 0.18, 'square', 0.22, 0.08, 60);
  }

  public playSkill() {
    this.tone(330, 0.07, 'triangle', 0.24, 0);
    this.tone(494, 0.07, 'triangle', 0.24, 0.05);
    this.tone(740, 0.12, 'sine', 0.26, 0.1);
    this.tone(988, 0.16, 'sine', 0.24, 0.16);
  }

  public playBossAlert() {
    for (let i = 0; i < 3; i++) {
      this.tone(220, 0.12, 'sawtooth', 0.24, i * 0.18, 440);
    }
  }

  public playVictory() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.tone(n, idx === 3 ? 0.35 : 0.11, 'square', 0.22, idx * 0.1);
    });
  }

  public playLevelUp() {
    const notes = [440, 554.37, 659.25, 880, 1108.73, 1318.51];
    notes.forEach((n, idx) => {
      this.tone(n, idx === notes.length - 1 ? 0.42 : 0.09, 'square', 0.22, idx * 0.08);
    });
  }

  public playDefeat() {
    const notes = [392, 349.23, 311.13, 261.63];
    notes.forEach((n, idx) => {
      this.tone(n, 0.2, 'sawtooth', 0.2, idx * 0.16);
    });
  }

  public startBgm() {
    if (this.bgmTimer !== null) return;
    // Minimal cyber-matrix arpeggio loop (Am / F / C / G) in low volume
    const bassLine = [
      110, 110, 164.81, 110, 130.81, 110, 146.83, 130.81,
      87.31, 87.31, 130.81, 87.31, 98, 98, 146.83, 123.47,
    ];
    const leadLine = [
      440, 0, 523.25, 0, 659.25, 587.33, 523.25, 0,
      349.23, 0, 440, 0, 392, 440, 493.88, 0,
    ];
    this.bgmTimer = window.setInterval(() => {
      if (!this.bgmEnabled) return;
      const ctx = this.ensureContext();
      if (!ctx || ctx.state !== 'running') return;
      const idx = this.bgmStep % bassLine.length;
      this.bgmStep++;

      const now = ctx.currentTime;
      const vol = this.sfxVolume * 0.07;

      const oscB = ctx.createOscillator();
      const gainB = ctx.createGain();
      oscB.type = 'triangle';
      oscB.frequency.setValueAtTime(bassLine[idx], now);
      gainB.gain.setValueAtTime(vol, now);
      gainB.gain.exponentialRampToValueAtTime(0.0001, now + 0.19);
      oscB.connect(gainB);
      gainB.connect(ctx.destination);
      oscB.start(now);
      oscB.stop(now + 0.2);

      const leadFreq = leadLine[idx];
      if (leadFreq > 0) {
        const oscL = ctx.createOscillator();
        const gainL = ctx.createGain();
        oscL.type = 'sine';
        oscL.frequency.setValueAtTime(leadFreq, now);
        gainL.gain.setValueAtTime(vol * 0.75, now);
        gainL.gain.exponentialRampToValueAtTime(0.0001, now + 0.17);
        oscL.connect(gainL);
        gainL.connect(ctx.destination);
        oscL.start(now);
        oscL.stop(now + 0.18);
      }
    }, 220);
  }

  public stopBgm() {
    if (this.bgmTimer !== null) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  public speakJapanese(text: string, slow = false): boolean {
    if (!this.ttsEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return false;
    }
    const clean = text.replace(/\{([^|]+)\|[^}]+\}/g, '$1').replace(/\[.*?\]/g, '').trim();
    if (!clean) return false;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(clean);
      utter.lang = 'ja-JP';
      if (this.jaVoice) utter.voice = this.jaVoice;
      utter.rate = slow ? Math.max(0.55, this.ttsRate * 0.65) : this.ttsRate;
      utter.pitch = 1.0;
      window.speechSynthesis.speak(utter);
      return true;
    } catch {
      return false;
    }
  }

  public hasJapaneseVoice(): boolean {
    return this.jaVoice !== null;
  }
}

export const audioEngine = new AudioEngine();
