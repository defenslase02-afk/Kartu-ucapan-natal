/**
 * FestiveAudio — Self-contained Web Audio Music Box & Holiday Sound Effects
 * Zero external audio files required; synthesizes warm celesta melodies & chimes.
 */
(function (global) {
  'use strict';

  const TRACK_LABELS = {
    'we-wish': 'We Wish You a Merry Christmas',
    'jingle-bells': 'Jingle Bells',
    'silent-night': 'Silent Night (Malam Kudus)',
    'auld-lang-syne': 'Auld Lang Syne (Tahun Baru)',
    none: 'Tanpa Musik'
  };

  // Melodies as [midiNote, beats, optionalBassMidi] (0 = rest)
  const MELODIES = {
    'we-wish': {
      tempo: 138,
      notes: [
        [62, 1, 55], [67, 1, null], [67, 0.5, null], [69, 0.5, null], [67, 0.5, null], [66, 0.5, null],
        [64, 1, 48], [64, 1, null], [64, 1, null],
        [69, 1, 50], [69, 0.5, null], [71, 0.5, null], [69, 0.5, null], [67, 0.5, null],
        [66, 1, 50], [62, 1, null], [62, 1, null],
        [71, 1, 52], [71, 0.5, null], [72, 0.5, null], [71, 0.5, null], [69, 0.5, null],
        [67, 1, 48], [64, 1, null], [62, 0.5, null], [62, 0.5, null],
        [64, 1, 50], [69, 1, null], [66, 1, null],
        [67, 2.5, 43], [0, 0.5, null]
      ]
    },
    'jingle-bells': {
      tempo: 152,
      notes: [
        [64, 1, 48], [64, 1, null], [64, 2, null],
        [64, 1, 48], [64, 1, null], [64, 2, null],
        [64, 1, 48], [67, 1, null], [60, 1.5, null], [62, 0.5, null],
        [64, 3, 48], [0, 1, null],
        [65, 1, 53], [65, 1, null], [65, 1.5, null], [65, 0.5, null],
        [65, 1, 48], [64, 1, null], [64, 1, null], [64, 0.5, null], [64, 0.5, null],
        [64, 1, 50], [62, 1, null], [62, 1, null], [64, 1, null],
        [62, 2, 55], [67, 2, 55],
        [64, 1, 48], [64, 1, null], [64, 2, null],
        [64, 1, 48], [64, 1, null], [64, 2, null],
        [64, 1, 48], [67, 1, null], [60, 1.5, null], [62, 0.5, null],
        [64, 3, 48], [0, 1, null],
        [65, 1, 53], [65, 1, null], [65, 1.5, null], [65, 0.5, null],
        [65, 1, 48], [64, 1, null], [64, 1, null], [64, 0.5, null], [64, 0.5, null],
        [67, 1, 55], [67, 1, null], [65, 1, null], [62, 1, null],
        [60, 3.5, 48], [0, 0.5, null]
      ]
    },
    'silent-night': {
      tempo: 88,
      notes: [
        [67, 1.5, 48], [69, 0.5, null], [67, 1, null],
        [64, 3, 48],
        [67, 1.5, 48], [69, 0.5, null], [67, 1, null],
        [64, 3, 48],
        [74, 2, 55], [74, 1, null],
        [71, 3, 55],
        [72, 2, 48], [72, 1, null],
        [67, 3, 48],
        [69, 2, 53], [69, 1, null],
        [72, 1.5, 53], [71, 0.5, null], [69, 1, null],
        [67, 1.5, 48], [69, 0.5, null], [67, 1, null],
        [64, 3, 48]
      ]
    },
    'auld-lang-syne': {
      tempo: 108,
      notes: [
        [60, 1, 53],
        [65, 1.5, 53], [65, 0.5, null], [65, 1, null], [69, 1, null],
        [67, 1.5, 48], [65, 0.5, null], [67, 1, null], [69, 1, null],
        [65, 1.5, 53], [65, 0.5, null], [69, 1, null], [72, 1, null],
        [74, 3, 58], [74, 1, null],
        [72, 1.5, 53], [69, 0.5, null], [69, 1, null], [65, 1, null],
        [67, 1.5, 48], [65, 0.5, null], [67, 1, null], [69, 0.5, null], [67, 0.5, null],
        [65, 1.5, 50], [62, 0.5, null], [62, 1, null], [60, 1, null],
        [65, 3, 53]
      ]
    }
  };

  function midiToFreq(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  class FestiveAudioEngine {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.isPlaying = false;
      this.trackId = 'we-wish';
      this.noteIndex = 0;
      this.nextNoteTime = 0;
      this.timerId = null;
      this.listeners = new Set();
    }

    ensureContext() {
      if (!this.ctx) {
        const AudioCtx = global.AudioContext || global.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0.28;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 3400;
        this.masterGain.connect(filter);
        filter.connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    onChange(fn) {
      this.listeners.add(fn);
      return () => this.listeners.delete(fn);
    }

    emit() {
      for (const fn of this.listeners) {
        fn({
          isPlaying: this.isPlaying,
          trackId: this.trackId,
          label: TRACK_LABELS[this.trackId] || ''
        });
      }
    }

    setTrack(trackId, autoPlayIfActive = true) {
      const normalized = TRACK_LABELS[trackId] ? trackId : 'we-wish';
      const wasPlaying = this.isPlaying;
      this.trackId = normalized;
      this.noteIndex = 0;
      if (normalized === 'none') {
        this.stop();
      } else if (wasPlaying && autoPlayIfActive) {
        this.play(normalized);
      } else {
        this.emit();
      }
    }

    playCelestaNote(midi, startTime, durationSec, volume = 0.24) {
      if (!this.ctx || !midi) return;
      const freq = midiToFreq(midi);

      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(freq, startTime);

      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(freq * 2, startTime);

      const overtoneGain = this.ctx.createGain();
      overtoneGain.gain.value = 0.16;

      osc1.connect(gain);
      osc2.connect(overtoneGain);
      overtoneGain.connect(gain);
      gain.connect(this.masterGain);

      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(volume, startTime + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0008, startTime + Math.max(0.35, durationSec * 1.15));

      osc1.start(startTime);
      osc2.start(startTime);
      const stopAt = startTime + Math.max(0.45, durationSec * 1.25);
      osc1.stop(stopAt);
      osc2.stop(stopAt);
    }

    playBassPad(midi, startTime, durationSec) {
      if (!this.ctx || !midi) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(midiToFreq(midi), startTime);

      osc.connect(gain);
      gain.connect(this.masterGain);

      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(0.09, startTime + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.0005, startTime + durationSec * 1.8);

      osc.start(startTime);
      osc.stop(startTime + durationSec * 1.85);
    }

    schedulerTick() {
      if (!this.isPlaying || !this.ctx) return;
      const track = MELODIES[this.trackId];
      if (!track) return;

      const secPerBeat = 60 / track.tempo;
      while (this.nextNoteTime < this.ctx.currentTime + 0.25) {
        const [midi, beats, bassMidi] = track.notes[this.noteIndex];
        const dur = beats * secPerBeat;
        if (midi > 0) {
          this.playCelestaNote(midi, this.nextNoteTime, dur);
        }
        if (bassMidi) {
          this.playBassPad(bassMidi, this.nextNoteTime, dur);
        }
        this.nextNoteTime += dur;
        this.noteIndex = (this.noteIndex + 1) % track.notes.length;
      }
    }

    play(trackId) {
      if (trackId) {
        this.trackId = TRACK_LABELS[trackId] ? trackId : this.trackId;
      }
      if (this.trackId === 'none') {
        this.stop();
        return;
      }
      const ctx = this.ensureContext();
      if (!ctx) return;

      if (this.timerId) {
        clearInterval(this.timerId);
        this.timerId = null;
      }
      this.isPlaying = true;
      this.noteIndex = 0;
      this.nextNoteTime = ctx.currentTime + 0.05;
      this.timerId = setInterval(() => this.schedulerTick(), 60);
      this.schedulerTick();
      this.emit();
    }

    stop() {
      this.isPlaying = false;
      if (this.timerId) {
        clearInterval(this.timerId);
        this.timerId = null;
      }
      this.emit();
    }

    toggle() {
      if (this.isPlaying) {
        this.stop();
      } else {
        if (this.trackId === 'none') {
          this.trackId = 'we-wish';
        }
        this.play(this.trackId);
      }
      return this.isPlaying;
    }

    playChime() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const notes = [72, 76, 79, 84];
      const now = ctx.currentTime;
      notes.forEach((n, idx) => {
        this.playCelestaNote(n, now + idx * 0.065, 0.55, 0.16);
      });
    }

    playFireworkPop() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.16);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.19);
    }
  }

  global.FestiveAudio = new FestiveAudioEngine();
  global.FESTIVE_TRACK_LABELS = TRACK_LABELS;
})(window);
