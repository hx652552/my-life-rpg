/**
 * 《为你留的最后一圈》Original Fairy-Tale Music Box & Waltz Web Audio Engine
 * 100% original composition (F Major / D Minor 3/4 waltz theme).
 * Continuous cross-shot playback with dynamic orchestration & gentle SFX.
 */
class FairyAudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.reverbNode = null;
    this.isMuted = false;
    this.isRunning = false;
    this.mood = 'memory'; // memory | nightwalk | awake | waltz | playful | wish | climax | ending
    this.stepIndex = 0;
    this.timerId = null;
    this.duckLevel = 1.0;

    // Original 16-bar 3/4 fairy waltz melody in F major (MIDI note numbers, 0 = rest)
    // Gentle, nostalgic, warm — never quotes copyrighted melodies.
    this.waltzMelody = [
      // Bar 1–4: Fmaj7 -> Dm7 -> Bbmaj7 -> C9
      72, 0, 74,   77, 0, 76,   74, 72, 69,   72, 0, 0,
      // Bar 5–8: Bbmaj7 -> Am7 -> Gm7 -> C7sus4
      74, 0, 77,   81, 0, 79,   77, 74, 72,   74, 0, 0,
      // Bar 9–12: Dm9 -> Am7 -> Bbmaj7 -> F/A
      81, 0, 79,   77, 76, 74,  77, 0, 74,    72, 0, 69,
      // Bar 13–16: Gm7 -> C7 -> Fmaj7 -> Fmaj7
      70, 0, 74,   76, 0, 79,   77, 0, 72,    69, 0, 0,
    ];

    this.bassRoots = [
      53, 50, 46, 48,
      46, 45, 43, 48,
      50, 45, 46, 45,
      43, 48, 53, 53,
    ];

    this.chords = [
      [60, 64, 69], [57, 60, 65], [58, 62, 65], [58, 62, 67],
      [58, 62, 69], [57, 60, 64], [55, 58, 62], [58, 60, 67],
      [57, 62, 65], [57, 60, 64], [58, 62, 65], [57, 60, 65],
      [55, 58, 62], [58, 64, 67], [57, 60, 65], [57, 60, 64],
    ];
  }

  midiToFreq(m) {
    return 440 * Math.pow(2, (m - 69) / 12);
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.88;
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.58;

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.72;

      this.reverbNode = this.createSoftReverb(2.3, 2.6);
      const reverbMix = this.ctx.createGain();
      reverbMix.gain.value = 0.36;

      this.musicGain.connect(this.masterGain);
      this.musicGain.connect(this.reverbNode);
      this.sfxGain.connect(this.masterGain);
      this.sfxGain.connect(this.reverbNode);
      this.reverbNode.connect(reverbMix);
      reverbMix.connect(this.masterGain);
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }

    if (!this.isRunning) {
      this.isRunning = true;
      this.scheduleNextBeat();
    }
  }

  createSoftReverb(duration, decay) {
    const rate = this.ctx.sampleRate;
    const len = Math.floor(rate * duration);
    const buf = this.ctx.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
      }
    }
    const conv = this.ctx.createConvolver();
    conv.buffer = buf;
    return conv;
  }

  setMuted(muted) {
    this.isMuted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.88, this.ctx.currentTime, 0.08);
    }
  }

  setMood(mood) {
    this.mood = mood;
    if (!this.musicGain || !this.ctx) return;
    const targets = {
      memory: 0.52,
      nightwalk: 0.42,
      awake: 0.48,
      waltz: 0.64,
      playful: 0.58,
      wish: 0.36,
      hush: 0.08,
      climax: 0.74,
      ending: 0.34,
    };
    const base = targets[mood] ?? 0.5;
    this.musicGain.gain.setTargetAtTime(base * this.duckLevel, this.ctx.currentTime, 0.45);
  }

  setDuck(level) {
    this.duckLevel = level;
    this.setMood(this.mood);
  }

  scheduleNextBeat() {
    if (!this.isRunning) return;
    const beatMsMap = {
      memory: 580,
      nightwalk: 640,
      awake: 560,
      waltz: 460,
      playful: 430,
      wish: 650,
      hush: 700,
      climax: 450,
      ending: 720,
    };
    const interval = beatMsMap[this.mood] || 520;
    this.playStep(this.stepIndex);
    this.stepIndex = (this.stepIndex + 1) % this.waltzMelody.length;
    this.timerId = setTimeout(() => this.scheduleNextBeat(), interval);
  }

  playStep(idx) {
    if (!this.ctx || this.ctx.state !== 'running' || this.mood === 'hush') return;
    const now = this.ctx.currentTime + 0.02;
    const bar = Math.floor(idx / 3);
    const beatInBar = idx % 3;
    const melodyNote = this.waltzMelody[idx];
    const bassNote = this.bassRoots[bar];
    const chord = this.chords[bar];

    if (this.mood === 'ending') {
      // Sparse dying music-box notes only
      if (melodyNote && idx < 18) {
        this.playMusicBox(this.midiToFreq(melodyNote), now, 0.16, 2.2);
      }
      return;
    }

    // Beat 1: Bass + warm string pad
    if (beatInBar === 0) {
      const bassGain = this.mood === 'climax' ? 0.22 : (this.mood === 'waltz' ? 0.17 : 0.12);
      this.playFeltPiano(this.midiToFreq(bassNote), now, bassGain, 1.8);

      if (this.mood === 'nightwalk' || this.mood === 'waltz' || this.mood === 'wish' || this.mood === 'climax') {
        const padGain = this.mood === 'climax' ? 0.085 : 0.048;
        chord.forEach((n) => this.playWarmString(this.midiToFreq(n), now, padGain, 2.1));
      }
    }

    // Beats 2 & 3: Gentle waltz accompaniment
    if ((beatInBar === 1 || beatInBar === 2) && (this.mood === 'waltz' || this.mood === 'playful' || this.mood === 'climax')) {
      const note = chord[beatInBar % chord.length];
      this.playFeltPiano(this.midiToFreq(note), now, this.mood === 'playful' ? 0.09 : 0.11, 0.85);
    }

    // Melody line
    if (melodyNote) {
      if (this.mood === 'memory' || this.mood === 'awake' || this.mood === 'wish') {
        this.playMusicBox(this.midiToFreq(melodyNote), now, 0.17, 1.9);
      } else if (this.mood === 'nightwalk') {
        if (beatInBar !== 2) {
          this.playFeltPiano(this.midiToFreq(melodyNote - 12), now, 0.14, 1.7);
        }
      } else if (this.mood === 'waltz' || this.mood === 'playful') {
        this.playMusicBox(this.midiToFreq(melodyNote), now, 0.18, 1.5);
        this.playFeltPiano(this.midiToFreq(melodyNote - 12), now, 0.09, 1.1);
      } else if (this.mood === 'climax') {
        this.playMusicBox(this.midiToFreq(melodyNote), now, 0.21, 1.8);
        this.playMusicBox(this.midiToFreq(melodyNote + 12), now + 0.015, 0.09, 1.4);
      }
    }
  }

  playMusicBox(freq, time, vol, dur) {
    const osc = this.ctx.createOscillator();
    const harm = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    const hg = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, time);
    harm.type = 'triangle';
    harm.frequency.setValueAtTime(freq * 2.002, time);

    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(vol, time + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    hg.gain.setValueAtTime(0.0001, time);
    hg.gain.linearRampToValueAtTime(vol * 0.24, time + 0.008);
    hg.gain.exponentialRampToValueAtTime(0.0001, time + dur * 0.42);

    osc.connect(g);
    harm.connect(hg);
    g.connect(this.musicGain);
    hg.connect(this.musicGain);

    osc.start(time);
    harm.start(time);
    osc.stop(time + dur + 0.05);
    harm.stop(time + dur + 0.05);
  }

  playFeltPiano(freq, time, vol, dur) {
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(2200, freq * 3.8), time);
    filter.frequency.exponentialRampToValueAtTime(Math.max(360, freq * 1.4), time + dur);

    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(vol, time + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    osc.connect(filter);
    filter.connect(g);
    g.connect(this.musicGain);
    osc.start(time);
    osc.stop(time + dur + 0.05);
  }

  playWarmString(freq, time, vol, dur) {
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, time);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(920, time);

    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(vol, time + 0.55);
    g.gain.linearRampToValueAtTime(vol * 0.8, time + dur - 0.5);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    osc.connect(filter);
    filter.connect(g);
    g.connect(this.musicGain);
    osc.start(time);
    osc.stop(time + dur + 0.05);
  }

  /* ---- Targeted Magical SFX ---- */
  sfxStarChime(pitchMidi = 84, vol = 0.22) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(this.midiToFreq(pitchMidi), now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 1.4);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 1.45);
  }

  sfxSparkleGliss(notes = [77, 81, 84, 86, 89], step = 0.07) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    notes.forEach((m, i) => {
      setTimeout(() => this.sfxStarChime(m, 0.14), i * step * 1000);
    });
  }

  sfxBulbCascade() {
    this.sfxSparkleGliss([72, 74, 77, 79, 81, 84, 86, 89], 0.16);
  }

  sfxPonyWake(idx) {
    const notes = [77, 81, 84];
    this.sfxStarChime(notes[idx % 3], 0.2);
  }

  sfxPonyTap(color) {
    const chords = {
      red: [77, 81, 84],
      black: [74, 77, 81],
      white: [81, 84, 89],
    };
    this.sfxSparkleGliss(chords[color] || [77, 81, 84], 0.055);
  }

  sfxTransformSwell() {
    this.sfxSparkleGliss([65, 69, 72, 74, 77, 81, 84, 89, 93], 0.085);
  }

  sfxCandleExtinguish() {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const rate = this.ctx.sampleRate;
    const len = Math.floor(rate * 0.75);
    const buf = this.ctx.createBuffer(1, len, rate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      d[i] = (Math.random() * 2 - 1) * Math.sin((i / len) * Math.PI);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(520, now);
    filter.Q.value = 1.2;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.16, now + 0.12);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.72);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    src.start(now);
  }

  sfxFireworkBloom() {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    // Soft distant boom + warm sparkle shimmer
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(115, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.35);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.14, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.4);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.42);
    this.sfxSparkleGliss([84, 88, 91, 96], 0.045);
  }
}

window.fairyAudio = new FairyAudioEngine();
