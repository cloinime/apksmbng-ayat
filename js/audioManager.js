/**
 * audioManager.js
 * 1) Pemutar audio murottal Syaikh Mishary Rashid Alafasy untuk seluruh 6.236 ayat (30 Juz)
 *    dengan dukungan multi-ayat berantai & fallback CDN otomatis.
 * 2) Efek suara adaptif via Web Audio API:
 *    - 'cartoon' (ceria untuk Mode Anak)
 *    - 'subtle' (halus & tenang untuk Mode Remaja / Dewasa)
 */

class AudioManager {
  constructor() {
    this.audioEl = new Audio();
    this.audioEl.preload = 'none';
    this.queue = [];
    this.isPlaying = false;
    this.onStateChange = null;
    this.sfxEnabled = true;
    this.sfxStyle = 'cartoon'; // 'cartoon' | 'subtle'
    this.murottalEnabled = true;
    this.audioCtx = null;

    this.audioEl.addEventListener('ended', () => {
      this._playNextInQueue();
    });

    this.audioEl.addEventListener('error', () => {
      if (this._currentItem && !this._usedFallback && this._currentItem.fallbackUrl) {
        this._usedFallback = true;
        this.audioEl.src = this._currentItem.fallbackUrl;
        this.audioEl.play().catch(() => this._handleStop(true));
      } else {
        this._handleStop(true);
      }
    });
  }

  setPreferences({ sfxEnabled, murottalEnabled, sfxStyle }) {
    if (typeof sfxEnabled === 'boolean') this.sfxEnabled = sfxEnabled;
    if (typeof sfxStyle === 'string') this.sfxStyle = sfxStyle;
    if (typeof murottalEnabled === 'boolean') {
      this.murottalEnabled = murottalEnabled;
      if (!murottalEnabled) this.stopMurottal();
    }
  }

  playVerses(verses, onStateChange = null) {
    this.stopMurottal();
    if (!verses || verses.length === 0) return;

    this.onStateChange = onStateChange;
    this.queue = verses.map((v) => ({
      url: v.audio_url,
      fallbackUrl: v.audio_fallback_url
    }));
    this.isPlaying = true;
    this._notify(true, false);
    this._playNextInQueue();
  }

  _playNextInQueue() {
    if (this.queue.length === 0) {
      this._handleStop(false);
      return;
    }
    const next = this.queue.shift();
    this._currentItem = next;
    this._usedFallback = false;
    this.audioEl.src = next.url;
    const playPromise = this.audioEl.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        if (!this._usedFallback && next.fallbackUrl) {
          this._usedFallback = true;
          this.audioEl.src = next.fallbackUrl;
          this.audioEl.play().catch(() => this._handleStop(true));
        } else {
          this._handleStop(true);
        }
      });
    }
  }

  stopMurottal() {
    this.queue = [];
    this._currentItem = null;
    try {
      this.audioEl.pause();
      this.audioEl.currentTime = 0;
    } catch {
      // Abaikan jika belum dimuat
    }
    if (this.isPlaying) {
      this.isPlaying = false;
      this._notify(false, false);
    }
  }

  _handleStop(hasError) {
    this.isPlaying = false;
    this.queue = [];
    this._currentItem = null;
    this._notify(false, hasError);
  }

  _notify(playing, hasError) {
    if (typeof this.onStateChange === 'function') {
      this.onStateChange(playing, hasError);
    }
  }

  _getCtx() {
    if (!this.sfxEnabled) return null;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    if (!this.audioCtx) {
      this.audioCtx = new AudioContextClass();
    }
    if (this.audioCtx.state === 'suspended') {
      this.audioCtx.resume().catch(() => {});
    }
    return this.audioCtx;
  }

  _playTone(freq, duration, type = 'sine', volume = 0.14, delay = 0) {
    const ctx = this._getCtx();
    if (!ctx) return;
    const volScale = this.sfxStyle === 'subtle' ? 0.45 : 1;
    const waveType = this.sfxStyle === 'subtle' ? 'sine' : type;

    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = waveType;
    osc.frequency.setValueAtTime(freq, start);

    gain.gain.setValueAtTime(0.001, start);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.002, volume * volScale), start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  playPop() {
    if (this.sfxStyle === 'subtle') {
      this._playTone(540, 0.055, 'sine', 0.1, 0);
      return;
    }
    this._playTone(520, 0.08, 'triangle', 0.15, 0);
    this._playTone(720, 0.07, 'sine', 0.1, 0.03);
  }

  playRemove() {
    this._playTone(420, 0.08, 'sine', 0.11, 0);
    if (this.sfxStyle !== 'subtle') {
      this._playTone(300, 0.08, 'sine', 0.08, 0.04);
    }
  }

  playHint() {
    this._playTone(660, 0.1, 'triangle', 0.14, 0);
    this._playTone(880, 0.14, 'triangle', 0.14, 0.08);
  }

  playCorrect() {
    if (this.sfxStyle === 'subtle') {
      this._playTone(523.25, 0.14, 'sine', 0.14, 0);
      this._playTone(659.25, 0.22, 'sine', 0.14, 0.1);
      return;
    }
    this._playTone(523.25, 0.12, 'triangle', 0.18, 0);
    this._playTone(659.25, 0.12, 'triangle', 0.18, 0.09);
    this._playTone(783.99, 0.14, 'triangle', 0.18, 0.18);
    this._playTone(1046.5, 0.25, 'sine', 0.18, 0.27);
  }

  playWrong() {
    this._playTone(310, 0.14, 'sine', 0.14, 0);
    this._playTone(255, 0.18, 'sine', 0.12, 0.12);
  }

  playTick() {
    this._playTone(880, 0.045, 'sine', 0.08, 0);
  }

  playFanfare() {
    if (this.sfxStyle === 'subtle') {
      this._playTone(523.25, 0.16, 'sine', 0.14, 0);
      this._playTone(659.25, 0.16, 'sine', 0.14, 0.12);
      this._playTone(783.99, 0.3, 'sine', 0.15, 0.24);
      return;
    }
    const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    const times = [0, 0.1, 0.2, 0.32, 0.46, 0.58];
    notes.forEach((f, idx) => {
      this._playTone(f, idx === notes.length - 1 ? 0.38 : 0.13, 'triangle', 0.18, times[idx]);
    });
  }
}

export const audioManager = new AudioManager();
