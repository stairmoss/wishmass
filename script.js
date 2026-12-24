(() => {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Built-in human-sounding Christmas message templates (no clichés, no AI filler).
  const TEMPLATES = {
    wholesome: {
      label: 'Wholesome',
      text: "As the snow falls and holiday lights glow, I wanted to send you this little wish. May this season bring you endless peace, laughter, and warmth. Wishing you a truly magical Christmas and a wonderful New Year!"
    },
    funny: {
      label: 'Funny',
      text: "Merry Christmas, {to}! May your socks actually match, your phone battery survive the family group chat, and your favorite snacks make it past Boxing Day. Sending good vibes and zero fruitcake."
    },
    short: {
      label: 'Short & Sweet',
      text: "Merry Christmas, {to}! Hope today is warm, easy, and full of good food. Catch up soon."
    },
    bestfriend: {
      label: 'Best Friend',
      text: "Honestly, this year was way better with you around. Thanks for the late-night texts, the terrible jokes, and always showing up when it counted. Have the best Christmas, {to} — next coffee is on me."
    },
    heartfelt: {
      label: 'Heartfelt',
      text: "I don't say it nearly enough, {to}, so I'm putting it in writing this Christmas: I'm really glad you're in my life. Hope you feel appreciated today and get to rest somewhere warm with people who love you."
    },
    family: {
      label: 'Family',
      text: "Merry Christmas, {to}! Even when life gets busy and we don't talk every day, you're always the first person I think of around the holidays. Can't wait to catch up properly soon."
    }
  };

  const TRACK_LABELS = {
    jingle: 'Jingle Bells',
    silent: 'Silent Night',
    wewish: 'We Wish You',
    cozy: 'Cozy Box'
  };

  // Compact URL-safe short code mappings (zero backend, UTF-8 safe)
  const TPL_TO_CODE = { wholesome: 'w', funny: 'f', short: 's', bestfriend: 'b', heartfelt: 'h', family: 'm' };
  const CODE_TO_TPL = Object.fromEntries(Object.entries(TPL_TO_CODE).map(([k, v]) => [v, k]));
  const TRK_TO_CODE = { jingle: 'j', silent: 's', wewish: 'w', cozy: 'c' };
  const CODE_TO_TRK = Object.fromEntries(Object.entries(TRK_TO_CODE).map(([k, v]) => [v, k]));

  function toBase64Url(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function fromBase64Url(b64u) {
    const pad = b64u.length % 4 === 0 ? '' : '='.repeat(4 - (b64u.length % 4));
    const bin = atob(b64u.replace(/-/g, '+').replace(/_/g, '/') + pad);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }

  function encodeShortState(s) {
    const to = (s.to || 'Friend').trim().slice(0, 40);
    const from = (s.from || 'stairmoss (Adarsh)').trim().slice(0, 40);
    const tpl = TPL_TO_CODE[s.tpl] || 'w';
    const trk = TRK_TO_CODE[s.track] || 'j';
    const msg = (s.msg || '').trim().slice(0, 500);
    // Trim trailing defaults so common links stay ultra-short!
    const arr = [to, from, tpl, trk, msg];
    while (arr.length > 0) {
      const last = arr[arr.length - 1];
      if (
        (arr.length === 5 && last === '') ||
        (arr.length === 4 && last === 'j') ||
        (arr.length === 3 && last === 'w') ||
        (arr.length === 2 && last === 'stairmoss (Adarsh)') ||
        (arr.length === 1 && last === 'Friend')
      ) {
        arr.pop();
      } else {
        break;
      }
    }
    return arr.length ? toBase64Url(JSON.stringify(arr)) : '';
  }

  function decodeShortState(code) {
    if (!code || typeof code !== 'string') return null;
    try {
      const parsed = JSON.parse(fromBase64Url(code.trim()));
      if (!Array.isArray(parsed)) return null;
      const clean = (v, fb, max) => (typeof v === 'string' && v.trim().length ? v.trim().slice(0, max) : fb);
      const rawTpl = CODE_TO_TPL[parsed[2]] || parsed[2] || 'wholesome';
      const rawTrk = CODE_TO_TRK[parsed[3]] || parsed[3] || 'jingle';
      return {
        to: clean(parsed[0], 'Friend', 40),
        from: clean(parsed[1], 'stairmoss (Adarsh)', 40),
        tpl: Object.prototype.hasOwnProperty.call(TEMPLATES, rawTpl) ? rawTpl : 'wholesome',
        track: Object.prototype.hasOwnProperty.call(TRACK_LABELS, rawTrk) ? rawTrk : 'jingle',
        msg: typeof parsed[4] === 'string' && parsed[4].trim().length ? parsed[4].trim().slice(0, 500) : ''
      };
    } catch (_) {
      return null;
    }
  }

  // Safe URL parameter parser: supports short hash (#code), ?c=code, and legacy ?to=&from=...
  function readParams() {
    const params = new URLSearchParams(window.location.search);
    const hashCode = window.location.hash ? window.location.hash.slice(1) : '';
    const shortCode = hashCode || params.get('c') || '';
    if (shortCode) {
      const decoded = decodeShortState(shortCode);
      if (decoded) return decoded;
    }

    const clean = (value, fallback, maxLen = 80) => {
      if (typeof value !== 'string') return fallback;
      const trimmed = value.trim().slice(0, maxLen);
      return trimmed.length ? trimmed : fallback;
    };

    const rawTpl = (params.get('tpl') || 'wholesome').trim().toLowerCase();
    const rawTrack = (params.get('track') || 'jingle').trim().toLowerCase();
    const rawMsg = params.get('msg');
    const customMsg = typeof rawMsg === 'string' && rawMsg.trim().length > 0
      ? rawMsg.trim().slice(0, 500)
      : '';

    return {
      to: clean(params.get('to'), 'Friend', 40),
      from: clean(params.get('from'), 'stairmoss (Adarsh)', 40),
      tpl: Object.prototype.hasOwnProperty.call(TEMPLATES, rawTpl) ? rawTpl : 'wholesome',
      track: Object.prototype.hasOwnProperty.call(TRACK_LABELS, rawTrack) ? rawTrack : 'jingle',
      msg: customMsg
    };
  }

  const state = {
    ...readParams(),
    stage: 1,
    highestStage: 1,
    cardIndex: 0,
    santaLineIndex: 0,
    envelopeOpened: false,
    globeInteracted: false,
    globeRevealTimer: null,
    audioUnlocked: false,
    isPlaying: false,
    isMuted: false
  };

  // DOM helpers
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  function formatTemplate(text, to, from) {
    return text.replace(/\{to\}/gi, to).replace(/\{from\}/gi, from);
  }

  function getActiveMessage() {
    const raw = state.msg || TEMPLATES[state.tpl].text;
    return formatTemplate(raw, state.to, state.from);
  }

  function buildShareUrl() {
    const code = encodeShortState(state);
    const base = window.location.origin !== 'null'
      ? `${window.location.origin}${window.location.pathname}`
      : window.location.href.split('?')[0].split('#')[0];
    return code ? `${base}#${code}` : base;
  }

  function syncTextBindings() {
    $('#intro-to').textContent = state.to;
    if ($('#intro-speech-to')) $('#intro-speech-to').textContent = state.to;
    if ($('#happy-to')) $('#happy-to').textContent = state.to;
    $('#intro-from').textContent = state.from;
    if ($('#card-to-name')) $('#card-to-name').textContent = state.to;
    $('#envelope-to').textContent = state.to;
    $('#letter-to').textContent = state.to;
    $('#letter-from').textContent = state.from;
    $('#letter-body').textContent = getActiveMessage();
    $('#letter-eyebrow').textContent = state.envelopeOpened ? `For ${state.to}` : 'A sealed note';

    // Update builder live preview
    $('#preview-to').textContent = state.to;
    $('#preview-from').textContent = state.from;
    $('#preview-body').textContent = getActiveMessage();
    $('#preview-tpl-pill').textContent = state.msg ? 'Custom' : TEMPLATES[state.tpl].label;
    $('#preview-track-pill').textContent = TRACK_LABELS[state.track];
    $('#share-url-output').value = buildShareUrl();

    // Update active track buttons across Stage 4 & Builder
    $$('.track-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.track === state.track);
    });
    $$('#builder-track-picker .chip').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.track === state.track);
    });
    $$('#template-picker .chip').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tpl === state.tpl);
    });

    document.title = `WishMass — Merry Christmas, ${state.to}`;
  }

  /* =========================================================
     WEB AUDIO API MUSIC ENGINE (Sample-Accurate Lookahead Scheduler)
     Zero external MP3s needed for Jingle Bells, History, etc.
     ========================================================= */
  const NOTE_FREQ = {
    C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.00, A3: 220.00, B3: 246.94,
    C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, Fs4: 369.99, G4: 392.00, A4: 440.00, Bb4: 466.16, B4: 493.88,
    C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, Fs5: 739.99, G5: 783.99, A5: 880.00, B5: 987.77
  };

  // [note, durationInBeats, optionalBassNote, optionalBell]
  const TRACKS = {
    jingle: {
      tempo: 136,
      sleighBells: true,
      notes: [
        // Phrase 1: "Jingle bells, jingle bells, jingle all the way"
        ['E5', 1, 'C4'], ['E5', 1], ['E5', 2, 'G3'],
        ['E5', 1, 'C4'], ['E5', 1], ['E5', 2, 'G3'],
        ['E5', 1, 'C4'], ['G5', 1], ['C5', 1.5, 'E4'], ['D5', 0.5],
        ['E5', 4, 'C4'],
        // Phrase 2: "Oh what fun it is to ride in a one-horse open sleigh"
        ['F5', 1, 'F3'], ['F5', 1], ['F5', 1.5, 'C4'], ['F5', 0.5],
        ['F5', 1, 'C4'], ['E5', 1], ['E5', 1, 'G3'], ['E5', 0.5], ['E5', 0.5],
        ['E5', 1, 'D4'], ['D5', 1], ['D5', 1, 'G3'], ['E5', 1],
        ['D5', 2, 'G3'], ['G5', 2, 'B3'],
        // Phrase 3: repeat "Jingle bells, jingle bells, jingle all the way"
        ['E5', 1, 'C4'], ['E5', 1], ['E5', 2, 'G3'],
        ['E5', 1, 'C4'], ['E5', 1], ['E5', 2, 'G3'],
        ['E5', 1, 'C4'], ['G5', 1], ['C5', 1.5, 'E4'], ['D5', 0.5],
        ['E5', 4, 'C4'],
        // Phrase 4: resolve cleanly home to C5!
        ['F5', 1, 'F3'], ['F5', 1], ['F5', 1.5, 'C4'], ['F5', 0.5],
        ['F5', 1, 'C4'], ['E5', 1], ['E5', 1, 'G3'], ['E5', 0.5], ['E5', 0.5],
        ['G5', 1, 'G3'], ['G5', 1], ['F5', 1, 'B3'], ['D5', 1],
        ['C5', 3, 'C4'], ['REST', 1]
      ]
    },
    silent: {
      tempo: 88,
      sleighBells: false,
      notes: [
        ['G4', 1.5, 'C4'], ['A4', 0.5], ['G4', 1], ['E4', 3, 'G3'],
        ['G4', 1.5, 'C4'], ['A4', 0.5], ['G4', 1], ['E4', 3, 'G3'],
        ['D5', 2, 'G3'], ['D5', 1], ['B4', 3, 'B3'],
        ['C5', 2, 'C4'], ['C5', 1], ['G4', 3, 'E4'],
        ['A4', 2, 'F3'], ['A4', 1], ['C5', 1.5, 'C4'], ['B4', 0.5], ['A4', 1],
        ['G4', 1.5, 'C4'], ['A4', 0.5], ['G4', 1], ['E4', 3, 'G3'],
        ['D5', 2, 'G3'], ['D5', 1], ['F5', 1.5, 'B3'], ['D5', 0.5], ['B4', 1],
        ['C5', 3, 'C4'], ['E5', 2, 'G3'], ['REST', 1]
      ]
    },
    wewish: {
      tempo: 132,
      sleighBells: true,
      notes: [
        ['D4', 1, 'G3'],
        ['G4', 1, 'G3'], ['G4', 0.5], ['A4', 0.5], ['G4', 0.5], ['Fs4', 0.5],
        ['E4', 1, 'C4'], ['E4', 1], ['E4', 1],
        ['A4', 1, 'A3'], ['A4', 0.5], ['B4', 0.5], ['A4', 0.5], ['G4', 0.5],
        ['Fs4', 1, 'D4'], ['D4', 1], ['D4', 1],
        ['B4', 1, 'B3'], ['B4', 0.5], ['C5', 0.5], ['B4', 0.5], ['A4', 0.5],
        ['G4', 1, 'E4'], ['E4', 1], ['D4', 0.5], ['D4', 0.5],
        ['E4', 1, 'C4'], ['A4', 1, 'D4'], ['Fs4', 1], ['G4', 2.5, 'G3'], ['REST', 0.5]
      ]
    },
    cozy: {
      tempo: 94,
      sleighBells: false,
      notes: [
        ['C4', 1, 'C3'], ['E4', 1], ['G4', 1], ['B4', 1], ['C5', 2, 'E3'], ['G4', 2],
        ['A3', 1, 'A3'], ['C4', 1], ['E4', 1], ['G4', 1], ['A4', 2, 'E3'], ['E4', 2],
        ['F4', 1, 'F3'], ['A4', 1], ['C5', 1], ['E5', 1], ['D5', 2, 'C4'], ['B4', 2],
        ['G4', 1, 'G3'], ['B4', 1], ['D5', 1], ['F5', 1], ['E5', 2, 'G3'], ['C5', 2, 'C4']
      ]
    }
  };

  // Dedicated calm reflective ambient soundtrack for Stage 4 (History & Meaning)
  const HISTORY_CHORDS = [
    { pad: ['C3', 'G3', 'B3', 'E4'], spark: ['G4', 'B4', 'E5'] }, // Cmaj7
    { pad: ['A3', 'E4', 'G4', 'C5'], spark: ['E5', 'C5', 'G4'] }, // Am7
    { pad: ['F3', 'C4', 'E4', 'A4'], spark: ['A4', 'C5', 'E5'] }, // Fmaj7
    { pad: ['G3', 'D4', 'E4', 'B4'], spark: ['D5', 'B4', 'G4'] }  // G6
  ];

  let audioCtx = null;
  let masterGain = null;
  let compressor = null;
  let noiseBuf = null;
  let melodyTimer = null;
  let nextNoteTime = 0;
  let noteIdx = 0;

  let historyTimer = null;
  let historyChordIdx = 0;
  let historyPlaying = false;

  function ensureAudio() {
    if (!audioCtx) {
      const AudioContextCls = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextCls) return null;
      audioCtx = new AudioContextCls();
      compressor = audioCtx.createDynamicsCompressor();
      compressor.threshold.value = -16;
      compressor.knee.value = 18;
      compressor.ratio.value = 4;
      compressor.attack.value = 0.005;
      compressor.release.value = 0.18;

      masterGain = audioCtx.createGain();
      masterGain.gain.value = state.isMuted ? 0 : 0.42;
      masterGain.connect(compressor);
      compressor.connect(audioCtx.destination);

      // Shared short white-noise buffer for subtle sleigh-bell shimmer
      const len = Math.floor(audioCtx.sampleRate * 0.09);
      noiseBuf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.25));
      }
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    state.audioUnlocked = true;
    $('#global-audio-btn').hidden = false;
    return audioCtx;
  }

  function scheduleBellNote(freq, startTime, duration = 0.65, volume = 0.42) {
    if (!audioCtx || state.isMuted || !freq) return;
    const t0 = Math.max(audioCtx.currentTime + 0.005, startTime);

    const osc = audioCtx.createOscillator();
    const harmonic = audioCtx.createOscillator();
    const noteGain = audioCtx.createGain();
    const filter = audioCtx.createBiquadFilter();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t0);

    harmonic.type = 'triangle';
    harmonic.frequency.setValueAtTime(freq * 2, t0);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2800, t0);

    noteGain.gain.setValueAtTime(0.0001, t0);
    noteGain.gain.linearRampToValueAtTime(volume, t0 + 0.015);
    noteGain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

    const hGain = audioCtx.createGain();
    hGain.gain.value = 0.18;

    osc.connect(filter);
    harmonic.connect(hGain);
    hGain.connect(filter);
    filter.connect(noteGain);
    noteGain.connect(masterGain);

    osc.start(t0);
    harmonic.start(t0);
    osc.stop(t0 + duration + 0.04);
    harmonic.stop(t0 + duration + 0.04);
  }

  function scheduleSleighBell(startTime, volume = 0.06) {
    if (!audioCtx || !noiseBuf || state.isMuted) return;
    const t0 = Math.max(audioCtx.currentTime + 0.005, startTime);
    const src = audioCtx.createBufferSource();
    src.buffer = noiseBuf;
    const hp = audioCtx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 5400;
    const g = audioCtx.createGain();
    g.gain.setValueAtTime(volume, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.085);
    src.connect(hp);
    hp.connect(g);
    g.connect(masterGain);
    src.start(t0);
  }

  function playBellNote(freq, duration = 0.65, volume = 0.42) {
    if (!audioCtx) return;
    scheduleBellNote(freq, audioCtx.currentTime, duration, volume);
  }

  function playChime(type = 'soft') {
    if (!ensureAudio() || state.isMuted) return;
    const now = audioCtx.currentTime;
    if (type === 'open') {
      scheduleBellNote(523.25, now, 0.7, 0.28);
      scheduleBellNote(659.25, now + 0.11, 0.8, 0.26);
      scheduleBellNote(783.99, now + 0.22, 1.0, 0.25);
    } else if (type === 'seal') {
      scheduleBellNote(587.33, now, 0.65, 0.26);
      scheduleBellNote(880.00, now + 0.13, 0.9, 0.24);
    } else {
      scheduleBellNote(659.25, now, 0.35, 0.22);
    }
  }

  function stopMelodyLoop() {
    if (melodyTimer) {
      clearInterval(melodyTimer);
      melodyTimer = null;
    }
    state.isPlaying = false;
    updateAudioUI();
  }

  function runMelodyScheduler() {
    if (!state.isPlaying || !audioCtx || state.isMuted) return;
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
      return;
    }
    const track = TRACKS[state.track] || TRACKS.jingle;
    const beatSec = 60 / track.tempo;
    const lookAhead = 0.16;

    // Catch up gracefully if tab was backgrounded
    if (nextNoteTime < audioCtx.currentTime - 0.05) {
      nextNoteTime = audioCtx.currentTime + 0.03;
    }

    while (nextNoteTime < audioCtx.currentTime + lookAhead) {
      const entry = track.notes[noteIdx % track.notes.length];
      const [noteName, beats, bassName] = entry;
      const durSec = beats * beatSec;

      if (noteName !== 'REST' && NOTE_FREQ[noteName]) {
        const freq = NOTE_FREQ[noteName];
        scheduleBellNote(freq, nextNoteTime, Math.max(0.32, durSec * 1.15), 0.36);
        if (bassName && NOTE_FREQ[bassName]) {
          scheduleBellNote(NOTE_FREQ[bassName], nextNoteTime, Math.max(0.65, durSec * 1.75), 0.18);
        }
        if (track.sleighBells && beats >= 1) {
          scheduleSleighBell(nextNoteTime, 0.055);
        }
      }

      nextNoteTime += durSec;
      noteIdx = (noteIdx + 1) % track.notes.length;
    }
  }

  function startMelody(reset = false) {
    if (!ensureAudio()) return;
    stopHistoryMusic();
    if (melodyTimer) {
      clearInterval(melodyTimer);
      melodyTimer = null;
    }
    if (reset) noteIdx = 0;
    state.isPlaying = true;
    state.isMuted = false;
    if (masterGain) masterGain.gain.setTargetAtTime(0.42, audioCtx.currentTime, 0.03);
    nextNoteTime = audioCtx.currentTime + 0.04;
    updateAudioUI();
    runMelodyScheduler();
    melodyTimer = setInterval(runMelodyScheduler, 32);
  }

  // Dedicated warm ambient soundtrack for Stage 4 (History & Meaning Reel)
  function playHistoryChord() {
    if (!historyPlaying || !audioCtx || state.isMuted) return;
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    const chord = HISTORY_CHORDS[historyChordIdx % HISTORY_CHORDS.length];
    const now = audioCtx.currentTime + 0.02;

    // Soft warm filtered organ/pad sustain
    for (const n of chord.pad) {
      const freq = NOTE_FREQ[n];
      if (!freq) continue;
      const osc = audioCtx.createOscillator();
      const filter = audioCtx.createBiquadFilter();
      const g = audioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(680, now);

      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.095, now + 0.9);
      g.gain.setValueAtTime(0.085, now + 3.0);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 4.4);

      osc.connect(filter);
      filter.connect(g);
      g.connect(masterGain);
      osc.start(now);
      osc.stop(now + 4.5);
    }

    // Gentle reflective celesta sparkle notes spaced cleanly apart
    chord.spark.forEach((n, i) => {
      const freq = NOTE_FREQ[n];
      if (!freq) return;
      scheduleBellNote(freq, now + 0.45 + i * 1.15, 1.8, 0.14);
    });

    historyChordIdx = (historyChordIdx + 1) % HISTORY_CHORDS.length;
  }

  function startHistoryMusic() {
    if (!ensureAudio()) return;
    stopMelodyLoop();
    stopHistoryMusic();
    historyPlaying = true;
    historyChordIdx = 0;
    if (masterGain) masterGain.gain.setTargetAtTime(state.isMuted ? 0 : 0.42, audioCtx.currentTime, 0.05);
    if (!state.isMuted) playHistoryChord();
    historyTimer = setInterval(playHistoryChord, 4200);
    updateAudioUI();
  }

  function stopHistoryMusic() {
    historyPlaying = false;
    if (historyTimer) {
      clearInterval(historyTimer);
      historyTimer = null;
    }
  }

  function toggleMute() {
    ensureAudio();
    const carolAudio = $('#carol-audio');
    if (state.stage === 2 && carolAudio) {
      state.isMuted = !state.isMuted;
      if (state.isMuted) carolAudio.pause();
      else carolAudio.play().catch(() => {});
      updateAudioUI();
      return;
    }
    if (state.stage === 4) {
      state.isMuted = !state.isMuted;
      if (masterGain && audioCtx) {
        masterGain.gain.setTargetAtTime(state.isMuted ? 0 : 0.42, audioCtx.currentTime, 0.04);
      }
      if (!state.isMuted && !historyPlaying) startHistoryMusic();
      updateAudioUI();
      return;
    }
    if (!state.isPlaying && (state.stage === 3 || state.stage >= 5)) {
      startMelody(false);
      return;
    }
    state.isMuted = !state.isMuted;
    if (masterGain && audioCtx) {
      masterGain.gain.setTargetAtTime(state.isMuted ? 0 : 0.42, audioCtx.currentTime, 0.04);
    }
    if (!state.isMuted && state.isPlaying && audioCtx) {
      nextNoteTime = audioCtx.currentTime + 0.04;
    }
    updateAudioUI();
  }

  function updateAudioUI() {
    const globalBtn = $('#global-audio-btn');
    const isEffectivelyOff = state.audioUnlocked ? state.isMuted : true;
    globalBtn.classList.toggle('muted', isEffectivelyOff);
    globalBtn.setAttribute('aria-label', isEffectivelyOff ? 'Unmute music' : 'Mute music');
    if ($('#music-toggle-label')) {
      $('#music-toggle-label').textContent = (state.isMuted || !state.isPlaying) ? '▶' : '❚❚';
    }
    if ($('#music-toggle-btn')) {
      $('#music-toggle-btn').setAttribute('aria-label', (state.isMuted || !state.isPlaying) ? 'Play music' : 'Pause music');
    }
  }

  /* =========================================================
     NAVIGATION & STAGE TRANSITIONS
     ========================================================= */
  function goToStage(num) {
    const clamped = Math.max(1, Math.min(7, num));
    state.stage = clamped;
    if (clamped > state.highestStage) state.highestStage = clamped;

    $$('.stage').forEach((el) => {
      el.classList.toggle('active', Number(el.dataset.stage) === clamped);
    });

    const stageFrame = $('.stage-frame');
    if (stageFrame) {
      stageFrame.classList.add('dark-hud');
      stageFrame.classList.toggle('stage-7-hud', clamped === 7);
    }

    // Stage 2: Play carol.mp3 exclusively (no synth melody / drum loop clashing)
    const carolAudio = $('#carol-audio');
    if (clamped === 2) {
      if (state.isPlaying) stopMelodyLoop();
      stopHistoryMusic();
      if (typeof stopCarolBeat === 'function') stopCarolBeat();
      if (carolAudio && state.audioUnlocked && !state.isMuted) {
        if (typeof connectCarolBeatAnalyser === 'function') connectCarolBeatAnalyser(carolAudio);
        carolAudio.currentTime = 0;
        carolAudio.play().catch(() => {});
      }
      if (typeof resizeCarolCanvas === 'function') resizeCarolCanvas();
      if (typeof launchCarolOpeningSalvo === 'function') launchCarolOpeningSalvo();
    } else {
      if (carolAudio) {
        carolAudio.pause();
      }
      if (typeof stopCarolBeat === 'function') stopCarolBeat();
      const s2 = $('#stage-2');
      if (s2) s2.classList.remove('beat-hit');
    }

    // Stage 3: Animated "Happy Christmas" — play selected song (Jingle Bells by default)
    if (clamped === 3) {
      if (typeof resizeHappyCanvas === 'function') resizeHappyCanvas();
      if (typeof spawnHappyBurst === 'function') spawnHappyBurst();
      if (state.audioUnlocked && !state.isMuted) {
        playChime('open');
        if (!state.isPlaying) startMelody(true);
      }
    }

    // Stage 4: Portrait History Reel — dedicated separate History music + ke-ke-ke typewriter ticks
    if (clamped === 4) {
      if (state.isPlaying) stopMelodyLoop();
      if (state.audioUnlocked && !state.isMuted) startHistoryMusic();
      if (typeof resizeReelFxCanvas === 'function') resizeReelFxCanvas();
      if (typeof startHistoryReel === 'function') startHistoryReel();
    } else {
      stopHistoryMusic();
      if (typeof stopHistoryReel === 'function') stopHistoryReel();
    }

    $$('.progress-dots .dot').forEach((dot) => {
      const step = Number(dot.dataset.step);
      dot.classList.toggle('active', step === clamped);
      dot.classList.toggle('visited', step < clamped || step <= state.highestStage);
      if (step === clamped) {
        dot.setAttribute('aria-current', 'step');
      } else {
        dot.removeAttribute('aria-current');
      }
    });

    if (clamped >= 5) {
      if (clamped === 5 && typeof resizeSgCanvases === 'function') resizeSgCanvases();
      if (state.audioUnlocked && !state.isPlaying && !state.isMuted) {
        startMelody(false);
      }
    }
  }

  /* =========================================================
     STAGE 2: SANTA & TREE INTERACTIONS
     ========================================================= */
  function getSantaLines() {
    return [
      `Ho Ho Ho! Merry Christmas, ${state.to}! Take a look around this winter wonderland!`,
      `Drag the snow island to explore every angle, ${state.to}!`,
      'There are a few cozy surprises waiting up next!'
    ];
  }

  /* =========================================================
     STAGE 2: CAROL TEAM FIREWORKS, NOTES, DRUM BEAT & SNOW
     ========================================================= */
  /* =========================================================
     STAGE 2: REAL AUDIO-REACTIVE BEAT VIBRATION (synced to carol.mp3 bass drum)
     ========================================================= */
  let carolBeatTimer = null;
  let carolBeatStep = 0;
  let carolAnalyser = null;
  let carolMediaSrc = null;
  let carolFreqData = null;
  let carolBassAvg = 90;
  let carolLastBeatMs = 0;
  let carolBeatClassTimer = null;

  function connectCarolBeatAnalyser(audioEl) {
    if (!audioEl || carolAnalyser || !ensureAudio()) return;
    try {
      carolMediaSrc = audioCtx.createMediaElementSource(audioEl);
      carolAnalyser = audioCtx.createAnalyser();
      carolAnalyser.fftSize = 256;
      carolAnalyser.smoothingTimeConstant = 0.65;
      carolFreqData = new Uint8Array(carolAnalyser.frequencyBinCount);
      carolMediaSrc.connect(carolAnalyser);
      carolAnalyser.connect(audioCtx.destination);
    } catch (_) {
      carolAnalyser = null;
    }
  }

  function sampleCarolBeat() {
    if (state.stage !== 2 || state.isMuted) return;
    const carolAudio = $('#carol-audio');
    if (!carolAudio || carolAudio.paused || !carolAnalyser || !carolFreqData) return;

    carolAnalyser.getByteFrequencyData(carolFreqData);
    // Low bass bins (~40-180 Hz) catch drum kicks cleanly
    let sum = 0;
    const binCount = 6;
    for (let i = 1; i <= binCount; i++) sum += carolFreqData[i];
    const bass = sum / binCount;

    carolBassAvg = carolBassAvg * 0.9 + bass * 0.1;
    const now = performance.now();
    if (bass > 118 && bass > carolBassAvg * 1.24 && now - carolLastBeatMs > 195) {
      carolLastBeatMs = now;
      // Subtle crisp haptic thump on Android phones supporting Vibration API
      if (navigator.vibrate && !prefersReducedMotion) {
        try { navigator.vibrate(bass > 195 ? 24 : 14); } catch (_) {}
      }
      // Subtle visual micro-pulse matching the beat (works on desktop too!)
      const s2 = $('#stage-2');
      if (s2 && !prefersReducedMotion) {
        s2.classList.add('beat-hit');
        clearTimeout(carolBeatClassTimer);
        carolBeatClassTimer = setTimeout(() => s2.classList.remove('beat-hit'), 110);
      }
    }
  }

  function playDrumKick(now) {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(128, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.14);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  function playDrumSnare(now, isCymbal = false) {
    const len = Math.floor(audioCtx.sampleRate * (isCymbal ? 0.16 : 0.08));
    const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * (isCymbal ? 0.35 : 0.25)));
    }
    const src = audioCtx.createBufferSource();
    src.buffer = buf;
    const filter = audioCtx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = isCymbal ? 4200 : 1200;
    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(isCymbal ? 0.045 : 0.075, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (isCymbal ? 0.16 : 0.08));
    src.connect(filter);
    filter.connect(gain);
    gain.connect(audioCtx.destination);
    src.start(now);
  }

  function stopCarolBeat() {
    clearInterval(carolBeatTimer);
    carolBeatTimer = null;
  }

  function startCarolBeat() {
    stopCarolBeat();
    carolBeatStep = 0;
    carolBeatTimer = setInterval(() => {
      if (state.stage !== 2 || !state.audioUnlocked || state.isMuted || !audioCtx) return;
      const now = audioCtx.currentTime;
      const step = carolBeatStep % 4;
      if (step === 0 || step === 2) playDrumKick(now);
      if (step === 1 || step === 3) playDrumSnare(now, step === 3);
      carolBeatStep += 1;
    }, 340);
  }

  const carolCanvas = $('#carol-fw-canvas');
  const carolCtx = carolCanvas ? carolCanvas.getContext('2d') : null;
  let carolRockets = [];
  let carolParticles = [];
  let carolNotes = [];
  let carolSnow = [];
  let carolLastFw = 0;

  function seedCarolSnow(w, h) {
    carolSnow = Array.from({ length: prefersReducedMotion ? 16 : 38 }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: 0.9 + Math.random() * 1.9,
      vy: 0.35 + Math.random() * 0.65,
      vx: (Math.random() - 0.5) * 0.3,
      alpha: 0.25 + Math.random() * 0.45,
      phase: Math.random() * Math.PI * 2
    }));
  }

  function resizeCarolCanvas() {
    if (!carolCanvas) return;
    const rect = carolCanvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(rect.width || window.innerWidth));
    const h = Math.max(1, Math.round(rect.height || window.innerHeight));
    carolCanvas.width = w * dpr;
    carolCanvas.height = h * dpr;
    carolCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!carolSnow.length) seedCarolSnow(w, h);
  }

  function launchCarolOpeningSalvo() {
    if (!carolCanvas) return;
    const w = carolCanvas.clientWidth || window.innerWidth;
    const h = carolCanvas.clientHeight || window.innerHeight;
    carolRockets = [];
    carolLastFw = 0;
    spawnRocket(w, h, 0.28);
    spawnRocket(w, h, 0.72);
    // Also pop one instant bright burst high in the sky so it's immediately festive
    burstFirework(w * 0.5, h * 0.16, '#ffd93d', '#ff6b6b');
  }

  function spawnRocket(w, h, xRatio) {
    const palette = ['#ff6b6b', '#ffd93d', '#6bcb77', '#fff8e7', '#ff9f43', '#f368e0', '#64dfdf'];
    const color = palette[Math.floor(Math.random() * palette.length)];
    const secondary = palette[Math.floor(Math.random() * palette.length)];
    const rx = typeof xRatio === 'number' ? xRatio : (0.14 + Math.random() * 0.72);
    carolRockets.push({
      x: w * rx,
      y: h * 0.42,
      targetY: h * (0.09 + Math.random() * 0.19),
      vx: (Math.random() - 0.5) * 0.85,
      vy: -(6.0 + Math.random() * 2.2),
      color,
      secondary,
      trail: []
    });
  }

  function burstFirework(cx, cy, color, secondary) {
    // Outer ring with glowing spark trails
    const outerCount = 30;
    for (let i = 0; i < outerCount; i++) {
      const a = (Math.PI * 2 * i) / outerCount + (Math.random() - 0.5) * 0.14;
      const spd = 1.8 + Math.random() * 2.5;
      carolParticles.push({
        x: cx, y: cy, px: cx, py: cy,
        vx: Math.cos(a) * spd, vy: Math.sin(a) * spd,
        life: 1, decay: 0.012 + Math.random() * 0.01,
        r: 1.7 + Math.random() * 1.7, color, twinkle: i % 3 === 0, core: false
      });
    }
    // Inner contrasting ring
    const innerCount = 16;
    for (let i = 0; i < innerCount; i++) {
      const a = (Math.PI * 2 * i) / innerCount + 0.12;
      const spd = 0.85 + Math.random() * 1.2;
      carolParticles.push({
        x: cx, y: cy, px: cx, py: cy,
        vx: Math.cos(a) * spd, vy: Math.sin(a) * spd,
        life: 0.95, decay: 0.015 + Math.random() * 0.01,
        r: 1.3 + Math.random() * 1.3, color: secondary, twinkle: true, core: false
      });
    }
    // Central bright flash core
    carolParticles.push({
      x: cx, y: cy, px: cx, py: cy,
      vx: 0, vy: 0, life: 0.85, decay: 0.075,
      r: 14, color: '#fff8d6', twinkle: false, core: true
    });
  }

  function animateCarolCanvas(t) {
    if (!carolCanvas || !carolCtx || state.stage !== 2) return;
    const w = carolCanvas.clientWidth || window.innerWidth;
    const h = carolCanvas.clientHeight || window.innerHeight;
    if (carolCanvas.width < 10) resizeCarolCanvas();
    if (!carolSnow.length) seedCarolSnow(w, h);

    carolCtx.clearRect(0, 0, w, h);

    // Subtle falling night snow / stardust
    for (const s of carolSnow) {
      s.y += s.vy;
      s.x += s.vx + Math.sin(t * 0.001 + s.phase) * 0.25;
      if (s.y > h + 6) { s.y = -4; s.x = Math.random() * w; }
      if (s.x < -6) s.x = w + 4;
      if (s.x > w + 6) s.x = -4;
      carolCtx.globalAlpha = s.alpha;
      carolCtx.fillStyle = '#fff9ec';
      carolCtx.beginPath();
      carolCtx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      carolCtx.fill();
    }

    // Launch ascending rockets periodically (even calmly if reduced-motion is on)
    const fwGap = prefersReducedMotion ? 1800 : 880;
    if ((carolLastFw === 0 || t - carolLastFw > fwGap) && carolRockets.length < 3) {
      carolLastFw = t;
      spawnRocket(w, h);
    }

    // Update & draw ascending rockets with golden spark trails
    const nextRockets = [];
    for (const rk of carolRockets) {
      rk.trail.push({ x: rk.x, y: rk.y });
      if (rk.trail.length > 10) rk.trail.shift();
      rk.x += rk.vx;
      rk.y += rk.vy;
      rk.vy *= 0.988;

      // Draw fading trail
      for (let i = 1; i < rk.trail.length; i++) {
        const ratio = i / rk.trail.length;
        carolCtx.globalAlpha = ratio * 0.78;
        carolCtx.strokeStyle = '#ffe599';
        carolCtx.lineWidth = Math.max(0.5, ratio * 2.6);
        carolCtx.beginPath();
        carolCtx.moveTo(rk.trail[i - 1].x, rk.trail[i - 1].y);
        carolCtx.lineTo(rk.trail[i].x, rk.trail[i].y);
        carolCtx.stroke();
      }
      // Bright rocket head
      carolCtx.globalAlpha = 1;
      carolCtx.fillStyle = '#ffffff';
      carolCtx.beginPath();
      carolCtx.arc(rk.x, rk.y, 2.8, 0, Math.PI * 2);
      carolCtx.fill();

      if (rk.y <= rk.targetY || rk.vy > -1.4) {
        burstFirework(rk.x, rk.y, rk.color, rk.secondary);
      } else {
        nextRockets.push(rk);
      }
    }
    carolRockets = nextRockets;

    // Multi-ring fireworks particles with streak trails & safe positive radius
    const nextParticles = [];
    for (const p of carolParticles) {
      p.px = p.x;
      p.py = p.y;
      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.core ? 0 : 0.032;
      p.vx *= 0.984;
      p.life -= p.decay;
      if (p.life <= 0.02) continue;
      nextParticles.push(p);

      const flicker = p.twinkle ? (0.55 + 0.45 * Math.sin(t * 0.025 + p.x)) : 1;
      carolCtx.globalAlpha = Math.max(0, Math.min(1, p.life * flicker));

      // Motion streak for fast outer sparks
      if (!p.core && Math.hypot(p.vx, p.vy) > 0.35) {
        carolCtx.strokeStyle = p.color;
        carolCtx.lineWidth = Math.max(0.8, p.r * 0.85);
        carolCtx.beginPath();
        carolCtx.moveTo(p.px, p.py);
        carolCtx.lineTo(p.x, p.y);
        carolCtx.stroke();
      }

      const drawR = Math.max(0.2, p.core ? p.r * p.life : p.r);
      carolCtx.fillStyle = p.color;
      carolCtx.beginPath();
      carolCtx.arc(p.x, p.y, drawR, 0, Math.PI * 2);
      carolCtx.fill();
    }
    carolParticles = nextParticles;

    // Rising colorful glowing music notes from the trumpet & singers
    if (Math.random() < 0.085 && carolNotes.length < 18) {
      const nColors = ['#ff8b7b', '#63d48f', '#f7d154', '#f8f4ec', '#ffbe76'];
      const origins = [0.16, 0.34, 0.5, 0.72, 0.84];
      const ox = origins[Math.floor(Math.random() * origins.length)];
      carolNotes.push({
        x: w * (ox + (Math.random() - 0.5) * 0.08),
        y: h * (0.48 + Math.random() * 0.22),
        vy: -0.65 - Math.random() * 0.85,
        drift: Math.random() * Math.PI * 2,
        size: 16 + Math.floor(Math.random() * 8),
        sym: ['♪', '♫', '♩'][Math.floor(Math.random() * 3)],
        color: nColors[Math.floor(Math.random() * nColors.length)],
        life: 1
      });
    }
    carolNotes = carolNotes.filter((n) => n.life > 0.02);
    for (const n of carolNotes) {
      n.y += n.vy;
      n.x += Math.sin(t * 0.0042 + n.drift) * 0.65;
      n.life -= 0.0068;
      if (n.life <= 0.02) continue;
      carolCtx.save();
      carolCtx.globalAlpha = Math.max(0, Math.min(1, n.life));
      carolCtx.font = `bold ${n.size}px sans-serif`;
      carolCtx.shadowColor = n.color;
      carolCtx.shadowBlur = 8;
      carolCtx.fillStyle = n.color;
      carolCtx.fillText(n.sym, n.x, n.y);
      carolCtx.restore();
    }
    carolCtx.globalAlpha = 1;
    sampleCarolBeat();
  }

  /* =========================================================
     STAGE 3: PORTRAIT HISTORY & MEANING REEL (KE-KE-KE SUBTITLES ONLY)
     ========================================================= */
  const REEL_SLIDES = [
    'Christmas celebrates the birth of Jesus Christ — hope, humility, and light arriving in the quiet of winter.',
    'For centuries, people have gathered on December 25th to celebrate peace on earth and goodwill toward everyone.',
    'It is a season to slow down, practice kindness, forgive old hurts, and share whatever warmth we have.',
    'More than gifts or lights, we celebrate Christmas to remember how deeply love connects us all.'
  ];

  const reelTypeEl = $('#reel-type-text');
  const reelSceneEls = $$('#reel-scenes .reel-scene');
  let reelIndex = 0;
  let reelChar = 0;
  let reelTimer = null;
  let reelHoldTimer = null;

  // Crisp subtle typewriter "ke-ke-ke" key click via Web Audio API
  function playKeyTick() {
    if (!state.audioUnlocked || state.isMuted || !audioCtx) return;
    const now = audioCtx.currentTime;
    const bufSize = Math.floor(audioCtx.sampleRate * 0.018);
    const buffer = audioCtx.createBuffer(1, bufSize, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufSize * 0.28));
    }
    const noise = audioCtx.createBufferSource();
    noise.buffer = buffer;

    const filter = audioCtx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1850 + Math.random() * 480;
    filter.Q.value = 2.6;

    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(0.085, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.02);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(audioCtx.destination);
    noise.start(now);
  }

  function stopHistoryReel() {
    clearInterval(reelTimer);
    clearTimeout(reelHoldTimer);
    reelTimer = null;
    reelHoldTimer = null;
    if (reelTypeEl) reelTypeEl.classList.remove('typing');
  }

  function showReelSlide(idx) {
    if (!reelTypeEl) return;
    stopHistoryReel();
    reelIndex = idx % REEL_SLIDES.length;
    reelChar = 0;
    reelSceneEls.forEach((el, i) => {
      el.classList.toggle('active', i === reelIndex);
    });
    const stage4 = $('#stage-4');
    if (stage4) stage4.dataset.scene = String(reelIndex);

    const line = REEL_SLIDES[reelIndex];
    if (prefersReducedMotion) {
      reelTypeEl.textContent = line;
      reelHoldTimer = setTimeout(() => showReelSlide(reelIndex + 1), 4500);
      return;
    }

    reelTypeEl.textContent = '';
    reelTypeEl.classList.add('typing');
    reelTimer = setInterval(() => {
      reelChar += 1;
      const ch = line[reelChar - 1];
      reelTypeEl.textContent = line.slice(0, reelChar);
      if (ch && ch !== ' ' && reelChar % 2 === 1) {
        playKeyTick();
      }
      if (reelChar >= line.length) {
        clearInterval(reelTimer);
        reelTimer = null;
        reelTypeEl.classList.remove('typing');
        reelHoldTimer = setTimeout(() => showReelSlide(reelIndex + 1), 2800);
      }
    }, 52);
  }

  function startHistoryReel() {
    if (typeof resizeReelFxCanvas === 'function') resizeReelFxCanvas();
    showReelSlide(0);
  }

  /* =========================================================
     STAGE 4: LIVE ATMOSPHERIC FX CANVAS (DUST MOTES, SNOW & EMBERS)
     ========================================================= */
  const reelFxCanvas = $('#reel-fx-canvas');
  const reelFxCtx = reelFxCanvas ? reelFxCanvas.getContext('2d') : null;
  let reelFxParticles = [];

  function seedReelFx(w, h) {
    const count = prefersReducedMotion ? 16 : 46;
    reelFxParticles = Array.from({ length: count }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: 1 + Math.random() * 2.4,
      speed: 0.28 + Math.random() * 0.72,
      drift: (Math.random() - 0.5) * 0.35,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.28 + Math.random() * 0.58
    }));
  }

  function resizeReelFxCanvas() {
    if (!reelFxCanvas) return;
    const rect = reelFxCanvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(rect.width || window.innerWidth));
    const h = Math.max(1, Math.round(rect.height || window.innerHeight));
    reelFxCanvas.width = w * dpr;
    reelFxCanvas.height = h * dpr;
    reelFxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!reelFxParticles.length) seedReelFx(w, h);
  }

  function animateReelFxCanvas(t) {
    if (!reelFxCanvas || !reelFxCtx || state.stage !== 4) return;
    const w = reelFxCanvas.clientWidth || window.innerWidth;
    const h = reelFxCanvas.clientHeight || window.innerHeight;
    if (reelFxCanvas.width < 10) resizeReelFxCanvas();
    if (!reelFxParticles.length) seedReelFx(w, h);

    reelFxCtx.clearRect(0, 0, w, h);

    // Scene 0: golden starlight dust motes | Scene 1: twilight snow | Scene 2: rising hearth embers | Scene 3: cozy village snowfall
    for (const p of reelFxParticles) {
      if (!prefersReducedMotion) {
        if (reelIndex === 2) {
          // Rising warm hearth embers from the fireplace
          p.y -= p.speed * 0.9;
          p.x += Math.sin(t * 0.002 + p.phase) * 0.45 + p.drift * 0.4;
          if (p.y < h * 0.14) {
            p.y = h * (0.58 + Math.random() * 0.12);
            p.x = w * (0.28 + Math.random() * 0.44);
          }
        } else if (reelIndex === 0) {
          // Gently drifting golden starlight dust motes
          p.y += p.speed * 0.25;
          p.x += Math.sin(t * 0.001 + p.phase) * 0.3;
          if (p.y > h + 6) { p.y = -4; p.x = Math.random() * w; }
        } else {
          // Peaceful winter snowfall (Scenes 1 & 3)
          p.y += p.speed * (reelIndex === 3 ? 0.95 : 0.72);
          p.x += p.drift + Math.sin(t * 0.0012 + p.phase) * 0.32;
          if (p.y > h + 6) { p.y = -4; p.x = Math.random() * w; }
        }
        if (p.x < -6) p.x = w + 4;
        if (p.x > w + 6) p.x = -4;
      }

      const twinkle = 0.65 + 0.35 * Math.sin(t * 0.003 + p.phase);
      reelFxCtx.save();
      reelFxCtx.globalAlpha = Math.max(0.08, p.alpha * twinkle);
      if (reelIndex === 2) {
        reelFxCtx.fillStyle = p.r > 2.2 ? '#ffae42' : '#ffe17d';
        reelFxCtx.shadowColor = '#ff9838';
        reelFxCtx.shadowBlur = 7;
      } else if (reelIndex === 0) {
        reelFxCtx.fillStyle = '#fff0b8';
        reelFxCtx.shadowColor = '#f5c660';
        reelFxCtx.shadowBlur = 6;
      } else {
        reelFxCtx.fillStyle = '#f8f9fc';
      }
      reelFxCtx.beginPath();
      reelFxCtx.arc(p.x, p.y, reelIndex === 2 ? p.r * 0.9 : p.r, 0, Math.PI * 2);
      reelFxCtx.fill();
      reelFxCtx.restore();
    }
  }

  function updateDeck() {}

  /* =========================================================
     STAGE 5: PHYSICAL SHAKE SNOW GLOBE (2-LAYER CIRCULAR PHYSICS)
     ========================================================= */
  const sgAssembly = $('#sg-assembly');
  const sgArcs = $('#sg-motion-arcs');
  const sgBackCanvas = $('#sg-back-canvas');
  const sgFrontCanvas = $('#sg-front-canvas');
  const sgBackCtx = sgBackCanvas ? sgBackCanvas.getContext('2d') : null;
  const sgFrontCtx = sgFrontCanvas ? sgFrontCanvas.getContext('2d') : null;

  let sgSize = 240;
  let sgTilt = 0;
  let sgTiltVel = 0;
  let sgSwirl = 0;
  let sgSwirlDir = 1;
  let sgArcTimer = null;
  let lastSgTime = 0;

  // Mixed physical particles: dots (light), 6-pt crystal flakes (flutter), yellow stars (tumble), green sprigs (heavy)
  const sgParticles = [];
  if (sgBackCanvas && sgFrontCanvas) {
    // 30 back dots (behind cottage for 3D depth)
    for (let i = 0; i < 30; i++) {
      sgParticles.push({
        layer: 'back', kind: 'dot',
        x: 24 + Math.random() * 192, y: 16 + Math.random() * 165,
        vx: (Math.random() - 0.5) * 0.25, vy: 0.24 + Math.random() * 0.36,
        r: 1.4 + Math.random() * 1.8, rot: 0, vrot: 0, phase: Math.random() * Math.PI * 2,
        settled: 0
      });
    }
    // 60 front snow dots
    for (let i = 0; i < 60; i++) {
      sgParticles.push({
        layer: 'front', kind: 'dot',
        x: 24 + Math.random() * 192, y: 16 + Math.random() * 165,
        vx: (Math.random() - 0.5) * 0.32, vy: 0.28 + Math.random() * 0.44,
        r: 1.5 + Math.random() * 2.3, rot: 0, vrot: 0, phase: Math.random() * Math.PI * 2,
        settled: 0
      });
    }
    // 14 crisp crystal 6-point snowflakes
    for (let i = 0; i < 14; i++) {
      sgParticles.push({
        layer: 'front', kind: 'flake',
        x: 28 + Math.random() * 184, y: 18 + Math.random() * 140,
        vx: 0, vy: 0.34 + Math.random() * 0.28,
        r: 5.0 + Math.random() * 2.6, rot: Math.random() * Math.PI, vrot: (Math.random() - 0.5) * 0.035,
        phase: Math.random() * Math.PI * 2,
        settled: 0
      });
    }
    // 8 yellow 5-point paper stars
    for (let i = 0; i < 8; i++) {
      sgParticles.push({
        layer: 'front', kind: 'star',
        x: 34 + Math.random() * 172, y: 20 + Math.random() * 130,
        vx: 0, vy: 0.42 + Math.random() * 0.26,
        r: 4.8 + Math.random() * 2.1, rot: Math.random() * Math.PI, vrot: (Math.random() - 0.5) * 0.05,
        phase: Math.random() * Math.PI * 2,
        settled: 0
      });
    }
    // 5 green pine sprigs (heavier — settle faster!)
    for (let i = 0; i < 5; i++) {
      sgParticles.push({
        layer: 'front', kind: 'sprig',
        x: 42 + Math.random() * 156, y: 26 + Math.random() * 110,
        vx: 0, vy: 0.65 + Math.random() * 0.3,
        r: 9, rot: Math.random() * Math.PI, vrot: (Math.random() - 0.5) * 0.06,
        phase: Math.random() * Math.PI * 2,
        settled: 0
      });
    }
  }

  function resizeSgCanvases() {
    if (!sgBackCanvas || !sgFrontCanvas) return;
    const dome = $('#sg-dome');
    const rect = dome ? dome.getBoundingClientRect() : null;
    const measured = rect && rect.width > 40 ? Math.round(rect.width) : 240;
    const oldSize = sgSize || 240;
    sgSize = measured;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    for (const c of [sgBackCanvas, sgFrontCanvas]) {
      c.width = sgSize * dpr;
      c.height = sgSize * dpr;
    }
    sgBackCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    sgFrontCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // Rescale particle coordinates smoothly if dome size changed
    if (oldSize > 0 && Math.abs(sgSize - oldSize) > 2) {
      const ratio = sgSize / oldSize;
      for (const p of sgParticles) {
        p.x *= ratio;
        p.y *= ratio;
      }
    }
  }

  function triggerSnowGlobeShake(dir = 1, power = 0.8, liftBonus = 0) {
    if (!sgAssembly) return;
    // Calibrated gentler shake scaling: small shakes feel calm, big shakes build a wide billowy storm
    const clampedP = Math.max(0.25, Math.min(1.4, power));
    sgSwirl = Math.min(2.2, sgSwirl + clampedP * 0.72);
    sgSwirlDir = dir >= 0 ? 1 : -1;
    sgTiltVel += sgSwirlDir * clampedP * 1.65;

    if (sgArcs) {
      sgArcs.classList.add('visible');
      clearTimeout(sgArcTimer);
      sgArcTimer = setTimeout(() => sgArcs.classList.remove('visible'), 850);
    }

    if (clampedP > 0.75 && navigator.vibrate) {
      navigator.vibrate(14);
    }

    const s = sgSize || 240;
    const cx = s / 2;
    const cy = s * 0.44;

    // Wide omnidirectional dispersion: spreads particles evenly throughout the WHOLE globe (never shoved to one side!)
    for (const p of sgParticles) {
      p.settled = 0;
      const weight = p.kind === 'sprig' ? 0.75 : p.kind === 'star' ? 0.85 : p.kind === 'flake' ? 0.95 : 1.0;
      // Gentle random 360-degree spread + soft pull slightly inward away from the glass walls
      const angle = Math.random() * Math.PI * 2;
      const spreadSpd = (0.45 + Math.random() * 1.45) * clampedP * weight;
      const toCenterX = (cx - p.x) / (s * 0.5);
      const toCenterY = (cy - p.y) / (s * 0.5);

      p.vx += (Math.cos(angle) * spreadSpd + toCenterX * 0.55 * clampedP - sgSwirlDir * 0.25 * clampedP) * weight;
      p.vy += (Math.sin(angle) * spreadSpd * 0.75 - (0.75 + Math.random() * 1.25 + liftBonus * 0.5) * clampedP + toCenterY * 0.35 * clampedP) * weight;
      p.vrot += (Math.random() - 0.5) * 0.1 * clampedP;
    }
  }

  if (sgAssembly) {
    let sgDrag = null;
    const startDrag = (x, y) => {
      sgDrag = { x, y };
      triggerSnowGlobeShake(Math.random() > 0.5 ? 1 : -1, 0.72, 0.25);
      playChime('soft');
    };
    const moveDrag = (x, y) => {
      if (!sgDrag) return;
      const dx = x - sgDrag.x;
      const dy = y - sgDrag.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 10) {
        triggerSnowGlobeShake(dx >= 0 ? 1 : -1, Math.min(1.1, dist * 0.025), Math.abs(dy) * 0.02);
        sgDrag = { x, y };
      }
    };
    if (window.PointerEvent) {
      sgAssembly.addEventListener('pointerdown', (e) => {
        try { sgAssembly.setPointerCapture(e.pointerId); } catch (_) {}
        startDrag(e.clientX, e.clientY);
      });
      sgAssembly.addEventListener('pointermove', (e) => moveDrag(e.clientX, e.clientY));
      sgAssembly.addEventListener('pointerup', () => { sgDrag = null; });
      sgAssembly.addEventListener('pointercancel', () => { sgDrag = null; });
    } else {
      sgAssembly.addEventListener('touchstart', (e) => {
        if (e.touches && e.touches[0]) startDrag(e.touches[0].clientX, e.touches[0].clientY);
      }, { passive: true });
      sgAssembly.addEventListener('touchmove', (e) => {
        if (e.touches && e.touches[0]) moveDrag(e.touches[0].clientX, e.touches[0].clientY);
      }, { passive: true });
      sgAssembly.addEventListener('touchend', () => { sgDrag = null; }, { passive: true });
    }
  }
  if ($('#sg-cue')) {
    $('#sg-cue').addEventListener('click', () => {
      triggerSnowGlobeShake(Math.random() > 0.5 ? 1 : -1, 1.35, 0.6);
      playChime('soft');
    });
  }

  function drawStar5(ctx, r) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const ang = (Math.PI / 5) * i - Math.PI / 2;
      const rad = i % 2 === 0 ? r : r * 0.45;
      if (i === 0) ctx.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
      else ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
    }
    ctx.closePath();
    ctx.fillStyle = '#f5cb52';
    ctx.fill();
  }

  function drawFlake6(ctx, r) {
    ctx.strokeStyle = 'rgba(255,255,255,0.96)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      ctx.stroke();
    }
  }

  function drawSprig(ctx, len) {
    ctx.strokeStyle = '#2d6e48';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-len, 0);
    ctx.lineTo(len, 0);
    ctx.stroke();
    ctx.lineWidth = 1.1;
    for (let x = -len + 2; x < len; x += 3.5) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 2, -3.5);
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 2, 3.5);
      ctx.stroke();
    }
  }

  function animateSnowGlobe(t) {
    if (!sgBackCtx || !sgFrontCtx || state.stage !== 5) {
      lastSgTime = t;
      return;
    }
    const dome = $('#sg-dome');
    if (dome) {
      const wNow = Math.round(dome.getBoundingClientRect().width);
      if (wNow > 40 && (Math.abs(wNow - sgSize) > 2 || sgBackCanvas.width < 10)) {
        resizeSgCanvases();
      }
    } else if (sgBackCanvas.width < 10) {
      resizeSgCanvases();
    }

    // Normalized delta time so 60Hz, 90Hz & 120Hz displays run identical physics!
    const rawDt = lastSgTime ? (t - lastSgTime) / 16.67 : 1;
    lastSgTime = t;
    const dt = Math.max(0.25, Math.min(2.0, rawDt));

    // Spring-damped tilt settle back upright (1-2 gentle bounces!)
    const k = 0.082 * dt;
    const damp = Math.pow(0.84, dt);
    sgTiltVel += -sgTilt * k;
    sgTiltVel *= damp;
    sgTilt += sgTiltVel * dt;
    sgTilt = Math.max(-16, Math.min(16, sgTilt));
    if (sgAssembly) {
      sgAssembly.style.transform = `rotate(${sgTilt.toFixed(2)}deg)`;
    }

    sgSwirl *= Math.pow(0.986, dt);
    const s = sgSize;
    const cx = s / 2;
    const cy = s / 2;
    const rad = s / 2;

    for (const ctx of [sgBackCtx, sgFrontCtx]) {
      ctx.clearRect(0, 0, s, s);
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, rad - 2, 0, Math.PI * 2);
      ctx.clip();
    }

    for (const p of sgParticles) {
      // Real-life water viscosity: distinct gravity & terminal fall speed per item
      const gravity = (p.kind === 'sprig' ? 0.036 : p.kind === 'star' ? 0.024 : p.kind === 'flake' ? 0.015 : 0.011) * dt;
      const terminalVy = p.kind === 'sprig' ? 1.18 : p.kind === 'star' ? 0.86 : p.kind === 'flake' ? 0.64 : 0.54;
      const swayAmp = p.kind === 'flake' ? 0.52 : p.kind === 'sprig' ? 0.28 : p.kind === 'star' ? 0.24 : 0.16;
      const swayFreq = p.kind === 'flake' ? 0.0018 : p.kind === 'sprig' ? 0.0013 : 0.0011;

      const dx = p.x - cx;
      const dy = p.y - cy;
      const bankY = s * 0.77 + Math.cos(((p.x - cx) / rad) * 1.45) * (s * 0.035);

      // Gentle resting period on snow bank when calm, then peacefully recycles from top arc
      if (p.settled > 0 && sgSwirl < 0.35) {
        p.settled -= dt;
        if (p.settled <= 0) {
          const rx = (Math.random() - 0.5) * (s * 0.72);
          const topArcY = cy - Math.sqrt(Math.max(1, (rad - 10) * (rad - 10) - rx * rx)) + Math.random() * 14;
          p.x = cx + rx;
          p.y = Math.max(8, topArcY);
          p.vx = (Math.random() - 0.5) * 0.25;
          p.vy = 0.14 + Math.random() * (terminalVy * 0.45);
        }
      } else {
        p.settled = 0;

        // Soft billowy swirl with inward centering pull (keeps snow swirling through the CENTER, never glued to the glass wall!)
        if (sgSwirl > 0.03) {
          const ndxS = dx / rad;
          const ndyS = dy / rad;
          const swirlPower = sgSwirl * 0.036 * dt;
          // Mild tangential drift + gentle inward restoring force proportional to distance from center
          p.vx += (-ndyS * swirlPower * sgSwirlDir) - (ndxS * sgSwirl * 0.042 * dt);
          p.vy += (ndxS * swirlPower * sgSwirlDir * 0.65) - (ndyS * sgSwirl * 0.032 * dt) - (sgSwirl * 0.012 * dt);
          // Subtle micro-turbulence keeps flakes evenly spread out
          p.vx += Math.sin(t * 0.0022 + p.phase * 3.1) * sgSwirl * 0.018 * dt;
        }

        // Gravity approaching natural Stokes terminal velocity
        p.vy += gravity;
        if (sgSwirl < 0.25 && p.vy > terminalVy) {
          p.vy += (terminalVy - p.vy) * 0.1 * dt;
        }

        // Viscous liquid drag + gentle speed cap so flakes always drift gracefully across the whole globe
        const dragX = Math.pow(0.955, dt);
        const dragY = Math.pow(0.968, dt);
        p.vx *= dragX;
        p.vy *= dragY;
        const spd = Math.hypot(p.vx, p.vy);
        if (spd > 4.2) {
          p.vx = (p.vx / spd) * 4.2;
          p.vy = (p.vy / spd) * 4.2;
        }
        const flutter = Math.sin(t * swayFreq + p.phase) * swayAmp * dt;
        p.x += p.vx * dt + flutter;
        p.y += p.vy * dt;

        // Gentle tumbling coupled to horizontal glide
        p.vrot += (flutter * 0.004 - p.vrot * 0.015) * dt;
        p.rot += p.vrot * dt;

        // Settle onto the curved snow bank when calm
        if (p.y >= bankY && sgSwirl < 0.28 && p.vy > 0) {
          p.y = bankY;
          p.vx = 0;
          p.vy = 0;
          p.settled = 36 + Math.random() * 68;
        }

        // Soft inner dome cushion: gently pushes snow back inward toward the middle instead of clinging to the sides!
        const ndx = p.x - cx;
        const ndy = p.y - cy;
        const dist = Math.hypot(ndx, ndy);
        const maxR = rad - Math.max(12, p.r * 1.4);
        if (dist > maxR && dist > 0.001) {
          const nx = ndx / dist;
          const ny = ndy / dist;
          p.x = cx + nx * (maxR - 1);
          p.y = cy + ny * (maxR - 1);
          const vn = p.vx * nx + p.vy * ny;
          if (vn > 0) {
            p.vx -= 1.25 * vn * nx;
            p.vy -= 1.25 * vn * ny;
          }
          // Gentle inward rebound away from the glass wall
          p.vx -= nx * 0.22 * dt;
          p.vy -= ny * 0.14 * dt;
        }
      }

      const ctx = p.layer === 'back' ? sgBackCtx : sgFrontCtx;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      if (p.kind === 'dot') {
        ctx.fillStyle = `rgba(255, 255, 255, ${p.layer === 'back' ? 0.52 : 0.88})`;
        ctx.beginPath();
        ctx.arc(0, 0, p.r, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'flake') {
        drawFlake6(ctx, p.r);
      } else if (p.kind === 'star') {
        drawStar5(ctx, p.r);
      } else if (p.kind === 'sprig') {
        drawSprig(ctx, p.r);
      }
      ctx.restore();
    }

    sgBackCtx.restore();
    sgFrontCtx.restore();
  }

  // DeviceMotion (3D accelerometer) + DeviceOrientation (gyroscope tilt) shake support
  // NOTE: On many Android phones (e.g. vivo/budget models), e.acceleration returns {0,0,0} instead of null,
  // so we MUST fall back to accelerationIncludingGravity delta + deviceorientation tilt!
  let lastShakeTime = 0;
  let lastAcc = null;
  let lastOrient = null;
  let motionActive = false;
  let motionAttached = false;

  const sgCueEl = $('#sg-cue');
  const isDesktopPointer = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  function updateSgCue() {
    if (!sgCueEl) return;
    if (isDesktopPointer || window.innerWidth >= 900) {
      sgCueEl.textContent = 'Shake the snow globe with your mouse';
    } else if (!window.isSecureContext) {
      sgCueEl.textContent = 'Tap or drag the globe to shake';
    } else {
      sgCueEl.textContent = 'Shake your phone';
    }
  }
  updateSgCue();
  window.addEventListener('resize', updateSgCue);

  function triggerFromMotion(dir, power, lift = 0.25) {
    const now = Date.now();
    if (now - lastShakeTime > 120) {
      lastShakeTime = now;
      triggerSnowGlobeShake(dir >= 0 ? 1 : -1, Math.max(0.35, Math.min(1.4, power)), lift);
    }
  }

  function handleDeviceMotion(e) {
    motionActive = true;
    if (state.stage !== 5) return;

    const lin = e.acceleration;
    const raw = e.accelerationIncludingGravity;
    const linMag = lin ? Math.hypot(lin.x || 0, lin.y || 0, lin.z || 0) : 0;

    // 1. Use linear acceleration ONLY when it reports non-zero movement
    if (linMag > 0.15) {
      if (linMag >= 3.2) {
        triggerFromMotion(lin.x || 0, linMag / 7.5, Math.abs(lin.y || 0) * 0.06);
      }
      return;
    }

    // 2. Fallback: 3D delta on accelerationIncludingGravity (works on ALL Android accelerometers!)
    if (raw && (raw.x !== null || raw.y !== null || raw.z !== null)) {
      const rx = raw.x || 0;
      const ry = raw.y || 0;
      const rz = raw.z || 0;
      if (lastAcc) {
        const dx = rx - lastAcc.x;
        const dy = ry - lastAcc.y;
        const dz = rz - lastAcc.z;
        const deltaMag = Math.hypot(dx, dy, dz);
        if (deltaMag >= 5.0) {
          triggerFromMotion(dx, deltaMag / 9.5, Math.abs(dy) * 0.05);
        }
      }
      lastAcc = { x: rx, y: ry, z: rz };
    }
  }

  function handleDeviceOrientation(e) {
    if (state.stage !== 5) return;
    const beta = typeof e.beta === 'number' ? e.beta : null;
    const gamma = typeof e.gamma === 'number' ? e.gamma : null;
    if (beta === null && gamma === null) return;
    const b = beta || 0;
    const g = gamma || 0;
    if (lastOrient) {
      const db = b - lastOrient.b;
      const dg = g - lastOrient.g;
      const mag = Math.hypot(db, dg);
      // Gentle tilt or quick wrist flick triggers smooth snow swirl!
      if (mag >= 9.5) {
        triggerFromMotion(dg, mag / 22, Math.abs(db) * 0.02);
      }
    }
    lastOrient = { b, g };
  }

  function attachDeviceMotion() {
    if (motionAttached) return;
    motionAttached = true;
    window.addEventListener('devicemotion', handleDeviceMotion, { passive: true });
    window.addEventListener('deviceorientation', handleDeviceOrientation, { passive: true });
    updateSgCue();
  }

  if (typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function') {
    const permBtn = $('#btn-motion-perm');
    if (permBtn) {
      permBtn.hidden = false;
      permBtn.addEventListener('click', () => {
        const reqs = [DeviceMotionEvent.requestPermission()];
        if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
          reqs.push(DeviceOrientationEvent.requestPermission().catch(() => 'denied'));
        }
        Promise.all(reqs)
          .then(([mRes]) => {
            if (mRes === 'granted') {
              attachDeviceMotion();
              permBtn.hidden = true;
            }
          })
          .catch(() => { permBtn.hidden = true; });
      });
    }
  } else if (typeof DeviceMotionEvent !== 'undefined' && window.isSecureContext) {
    attachDeviceMotion();
  }

  /* =========================================================
     STAGE 5: ENVELOPE OPENING + PETAL/SPARKLE BURST
     ========================================================= */
  const petalCanvas = $('#petal-canvas');
  const petalCtx = petalCanvas.getContext('2d');
  let petals = [];

  function resizePetalCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    petalCanvas.width = window.innerWidth * dpr;
    petalCanvas.height = window.innerHeight * dpr;
    petalCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function spawnPetals() {
    if (prefersReducedMotion) return;
    resizePetalCanvas();
    const originX = window.innerWidth / 2;
    const originY = window.innerHeight / 2;
    const colors = ['#c41e3a', '#ffffff', '#df2947', '#f5c16c'];

    petals = Array.from({ length: 46 }, () => {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.6 + Math.random() * 4.2;
      return {
        x: originX + (Math.random() - 0.5) * 40,
        y: originY + (Math.random() - 0.5) * 20,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2.6,
        size: 3 + Math.random() * 5,
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 0.14,
        alpha: 1,
        color: colors[Math.floor(Math.random() * colors.length)]
      };
    });
  }

  function animatePetals() {
    if (!petals.length) return;
    petalCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    petals = petals.filter((p) => p.alpha > 0.02);

    for (const p of petals) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.055;
      p.vx *= 0.99;
      p.rot += p.vrot;
      p.alpha -= 0.011;

      petalCtx.save();
      petalCtx.globalAlpha = Math.max(0, p.alpha);
      petalCtx.translate(p.x, p.y);
      petalCtx.rotate(p.rot);
      petalCtx.fillStyle = p.color;
      petalCtx.beginPath();
      petalCtx.ellipse(0, 0, p.size, p.size * 0.55, 0, 0, Math.PI * 2);
      petalCtx.fill();
      petalCtx.restore();
    }
  }

  let typewriterTimer = null;

  function stopTypewriter(finishText = true) {
    if (typewriterTimer) {
      clearInterval(typewriterTimer);
      typewriterTimer = null;
    }
    const bodyEl = $('#letter-body');
    bodyEl.classList.remove('typing');
    if (finishText) {
      bodyEl.textContent = getActiveMessage();
    }
  }

  function startTypewriter() {
    stopTypewriter(false);
    const bodyEl = $('#letter-body');
    const fullText = getActiveMessage();
    if (prefersReducedMotion || !fullText) {
      bodyEl.textContent = fullText;
      return;
    }
    let idx = 0;
    bodyEl.textContent = '';
    bodyEl.classList.add('typing');
    typewriterTimer = setInterval(() => {
      idx += 2;
      bodyEl.textContent = fullText.slice(0, idx);
      if (idx >= fullText.length) {
        stopTypewriter(true);
      }
    }, 24);
  }

  $('#letter-paper').addEventListener('click', () => {
    if (typewriterTimer) stopTypewriter(true);
  });

  function setEnvelopeOpened(opened) {
    state.envelopeOpened = opened;
    $('#envelope-stage').classList.toggle('opened', opened);
    $('#letter-paper').setAttribute('aria-hidden', opened ? 'false' : 'true');
    if ($('#envelope-hint')) $('#envelope-hint').hidden = opened;
    if ($('#btn-reseal')) $('#btn-reseal').hidden = !opened;
    if ($('#letter-eyebrow')) $('#letter-eyebrow').textContent = opened ? `For ${state.to}` : 'A sealed note';
    if (opened) {
      playChime('seal');
      spawnPetals();
      startTypewriter();
    } else {
      stopTypewriter(true);
    }
  }

  $('#envelope-btn').addEventListener('click', () => setEnvelopeOpened(true));
  if ($('#btn-reseal')) {
    $('#btn-reseal').addEventListener('click', () => setEnvelopeOpened(false));
  }

  /* =========================================================
     STAGE 6: CUSTOMIZE & SEND YOURS BUILDER
     ========================================================= */
  const builderModal = $('#builder-modal');
  const inputTo = $('#input-to');
  const inputFrom = $('#input-from');
  const inputMsg = $('#input-msg');
  const btnCopy = $('#btn-copy-link');

  function openBuilder() {
    goToStage(7);
    if ($('#p7-to')) $('#p7-to').value = state.to;
    if ($('#p7-from')) $('#p7-from').value = state.from;
    if ($('#p7-tpl')) $('#p7-tpl').value = state.tpl;
    if ($('#p7-msg')) $('#p7-msg').value = state.msg || TEMPLATES[state.tpl].text;
    if ($('#p7-track')) $('#p7-track').value = TRACK_LABELS[state.track] ? state.track : 'carol';
    if ($('#p7-scroll-wrap')) $('#p7-scroll-wrap').scrollTop = 0;
  }

  // Page 7 live form & share wiring
  const p7To = $('#p7-to');
  const p7From = $('#p7-from');
  const p7Tpl = $('#p7-tpl');
  const p7Msg = $('#p7-msg');
  const p7Track = $('#p7-track');

  if (p7To) {
    p7To.addEventListener('input', () => {
      state.to = p7To.value.trim() || 'Friend';
      syncTextBindings();
    });
  }
  if (p7From) {
    p7From.addEventListener('input', () => {
      state.from = p7From.value.trim() || 'stairmoss (Adarsh)';
      syncTextBindings();
    });
  }
  if (p7Tpl) {
    p7Tpl.addEventListener('change', () => {
      state.tpl = p7Tpl.value;
      state.msg = '';
      if (p7Msg) p7Msg.value = TEMPLATES[state.tpl].text;
      syncTextBindings();
    });
  }
  if (p7Msg) {
    p7Msg.addEventListener('input', () => {
      state.msg = p7Msg.value;
      syncTextBindings();
    });
  }
  if (p7Track) {
    p7Track.addEventListener('change', () => {
      if (p7Track.value !== 'carol') {
        state.track = p7Track.value;
        syncTextBindings();
        if (state.audioUnlocked && !state.isMuted) startMelody(true);
      }
    });
  }

  if ($('#p7-preview-btn')) {
    $('#p7-preview-btn').addEventListener('click', () => {
      goToStage(1);
    });
  }

  function copyTextWithFeedback(text, btn, defaultLabel) {
    const done = () => {
      if (!btn) return;
      btn.textContent = 'Copied!';
      setTimeout(() => { btn.textContent = defaultLabel; }, 1800);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(() => { done(); });
    } else {
      done();
    }
  }

  if ($('#p7-copy-btn')) {
    $('#p7-copy-btn').addEventListener('click', () => {
      copyTextWithFeedback(buildShareUrl(), $('#p7-copy-btn'), 'Copy Link');
    });
  }
  function wrapCanvasText(ctx, text, maxWidth) {
    const words = text.split(/\s+/);
    const lines = [];
    let current = '';
    for (const w of words) {
      const test = current ? `${current} ${w}` : w;
      if (ctx.measureText(test).width > maxWidth && current) {
        lines.push(current);
        current = w;
      } else {
        current = test;
      }
    }
    if (current) lines.push(current);
    return lines;
  }

  function loadImg(src) {
    return new Promise((resolve) => {
      const im = new Image();
      im.onload = () => resolve(im);
      im.onerror = () => resolve(null);
      im.src = src;
    });
  }

  async function renderWishCardBlob() {
    const W = 1080;
    const H = 1920;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const ctx = c.getContext('2d');

    ctx.fillStyle = '#a31820';
    ctx.fillRect(0, 0, W, H);

    // Subtle double cream frame
    ctx.strokeStyle = 'rgba(246, 239, 226, 0.72)';
    ctx.lineWidth = 4;
    ctx.strokeRect(44, 44, W - 88, H - 88);

    const [leftImg, rightImg] = await Promise.all([
      loadImg('assets/ascii-border-left.png'),
      loadImg('assets/ascii-border-right.png')
    ]);
    const borderW = 196;
    if (leftImg) {
      const bh = borderW * (leftImg.height / leftImg.width);
      ctx.drawImage(leftImg, 0, H - bh, borderW, bh);
    }
    if (rightImg) {
      const bh = borderW * (rightImg.height / rightImg.width);
      ctx.drawImage(rightImg, W - borderW, H - bh, borderW, bh);
    }

    ctx.textAlign = 'center';
    ctx.fillStyle = '#f5d184';
    ctx.font = '700 44px "Playfair Display", Georgia, serif';
    ctx.fillText('WishMass', W / 2, 260);

    ctx.fillStyle = 'rgba(246, 239, 226, 0.85)';
    ctx.font = '600 30px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('A CHRISTMAS CARD FOR', W / 2, 460);

    ctx.fillStyle = '#f6efe2';
    ctx.font = '700 104px "Playfair Display", Georgia, serif';
    ctx.fillText('Merry Christmas', W / 2, 590);

    ctx.fillStyle = '#f5d184';
    ctx.font = 'italic 600 72px "Playfair Display", Georgia, serif';
    ctx.fillText(state.to || 'Everyone', W / 2, 690);

    ctx.fillStyle = '#f6efe2';
    ctx.font = '400 40px "Plus Jakarta Sans", sans-serif';
    const lines = wrapCanvasText(ctx, getActiveMessage(), 640);
    let y = 850;
    for (const line of lines.slice(0, 9)) {
      ctx.fillText(line, W / 2, y);
      y += 60;
    }

    ctx.fillStyle = '#f6efe2';
    ctx.font = '600 42px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`From ${state.from || 'stairmoss (Adarsh)'}`, W / 2, Math.max(y + 80, 1280));

    const cleanUrl = window.location.origin + window.location.pathname;
    ctx.fillStyle = 'rgba(246, 239, 226, 0.78)';
    ctx.font = '500 28px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Create your own card on WishMass', W / 2, 1690);
    ctx.fillStyle = '#f5d184';
    ctx.font = '600 28px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(cleanUrl, W / 2, 1736);

    return new Promise((resolve) => c.toBlob(resolve, 'image/png'));
  }

  function downloadBlob(blob, filename) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  }

  if ($('#p7-wa-btn')) {
    $('#p7-wa-btn').addEventListener('click', async () => {
      const btn = $('#p7-wa-btn');
      const shareUrl = buildShareUrl();
      const msg = `Merry Christmas, ${state.to}! Open your WishMass card: ${shareUrl}`;
      if (btn) btn.textContent = 'Preparing...';
      try {
        const blob = await renderWishCardBlob();
        const file = blob ? new File([blob], 'wishmass-card.png', { type: 'image/png' }) : null;
        if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: `WishMass — Merry Christmas, ${state.to}!`,
            text: msg
          });
          if (btn) {
            btn.textContent = 'Shared!';
            setTimeout(() => { btn.textContent = 'WhatsApp'; }, 1800);
          }
          return;
        }
      } catch (_) {}
      if (btn) btn.textContent = 'WhatsApp';
      window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
    });
  }

  function buildInstagramTemplateText() {
    const shareUrl = buildShareUrl();
    const cleanUrl = window.location.origin + window.location.pathname;
    const toName = (state.to || 'Everyone').trim();
    const fromName = (state.from || 'stairmoss (Adarsh)').trim();
    return [
      `Merry Christmas, ${toName}!`,
      '',
      getActiveMessage(),
      '',
      `From ${fromName}`,
      '',
      `Open your WishMass card: ${shareUrl}`,
      `Create your own: ${cleanUrl}`
    ].join('\n');
  }

  async function shareInstagramStory() {
    const btn = $('#p7-ig-btn');
    const shareUrl = buildShareUrl();
    const templateText = buildInstagramTemplateText();

    // Always copy template text + short link for Instagram Link sticker
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(templateText).catch(() => {});
    }

    if (btn) btn.textContent = 'Preparing...';
    const blob = await renderWishCardBlob();
    const file = blob ? new File([blob], 'wishmass-story.png', { type: 'image/png' }) : null;

    // Mobile NGL-style hand-off via native OS share sheet (includes Instagram Stories with photo!)
    try {
      if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: `WishMass — Merry Christmas, ${state.to}!`,
          text: `Open your WishMass card: ${shareUrl}`
        });
        if (btn) {
          btn.textContent = 'Shared!';
          setTimeout(() => { btn.textContent = 'Instagram'; }, 1800);
        }
        return;
      }
    } catch (_) {}

    // Fallback: download photo + keep link/template copied + open Instagram
    if (blob) downloadBlob(blob, 'wishmass-story.png');
    if (btn) {
      btn.textContent = 'Photo + Link!';
      setTimeout(() => { btn.textContent = 'Instagram'; }, 2400);
    }

    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    if (isMobile) {
      const fallbackTimer = setTimeout(() => {
        if (!document.hidden) {
          window.open('https://www.instagram.com/', '_blank', 'noopener,noreferrer');
        }
      }, 1400);
      const cancelFallback = () => {
        clearTimeout(fallbackTimer);
        window.removeEventListener('pagehide', cancelFallback);
        document.removeEventListener('visibilitychange', onVisChange);
      };
      const onVisChange = () => {
        if (document.hidden) cancelFallback();
      };
      window.addEventListener('pagehide', cancelFallback);
      document.addEventListener('visibilitychange', onVisChange);
      window.location.href = 'instagram://story-camera';
    } else {
      window.open('https://www.instagram.com/', '_blank', 'noopener,noreferrer');
    }
  }

  if ($('#p7-ig-btn')) {
    $('#p7-ig-btn').addEventListener('click', shareInstagramStory);
  }
  if ($('#p7-sms-btn')) {
    $('#p7-sms-btn').addEventListener('click', () => {
      const msg = `Merry Christmas, ${state.to}! Open your card: ${buildShareUrl()}`;
      window.open(`sms:?body=${encodeURIComponent(msg)}`);
    });
  }
  if ($('#p7-scroll-down')) {
    $('#p7-scroll-down').addEventListener('click', () => {
      const el = $('#p7-credits');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    });
  }
  if ($('#p7-scroll-up')) {
    $('#p7-scroll-up').addEventListener('click', () => {
      const wrap = $('#p7-scroll-wrap');
      if (wrap) wrap.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }
  if ($('#p7-share-site')) {
    $('#p7-share-site').addEventListener('click', () => {
      const url = window.location.origin + window.location.pathname;
      if (navigator.share) {
        navigator.share({ title: 'Christmas Greeting Card', text: 'Create & send a custom Christmas card!', url }).catch(() => {});
      } else {
        copyTextWithFeedback(url, $('#p7-share-site'), 'Share This Site');
      }
    });
  }
  if ($('#p7-share-repo')) {
    $('#p7-share-repo').addEventListener('click', () => {
      const url = 'https://github.com/stairmoss/wishmass';
      if (navigator.share) {
        navigator.share({ title: 'WishMass on GitHub', text: 'Check out the open-source Christmas greeting card by stairmoss!', url }).catch(() => {});
      } else {
        copyTextWithFeedback(url, $('#p7-share-repo'), 'Share Repo');
      }
    });
  }

  function closeBuilder() {
    builderModal.hidden = true;
    $('#btn-open-builder').focus();
  }

  $('#btn-open-builder').addEventListener('click', openBuilder);
  $('#btn-close-builder').addEventListener('click', closeBuilder);
  $('#btn-apply-view').addEventListener('click', () => {
    closeBuilder();
    if (!state.envelopeOpened) setEnvelopeOpened(true);
  });

  builderModal.addEventListener('click', (e) => {
    if (e.target === builderModal) closeBuilder();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !builderModal.hidden) closeBuilder();
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (builderModal.hidden) {
      if (e.key === 'ArrowRight') goToStage(Math.min(7, state.stage + 1));
      if (e.key === 'ArrowLeft') goToStage(Math.max(1, state.stage - 1));
    }
  });

  inputTo.addEventListener('input', () => {
    state.to = inputTo.value.trim() || 'Friend';
    syncTextBindings();
  });

  inputFrom.addEventListener('input', () => {
    state.from = inputFrom.value.trim() || 'stairmoss (Adarsh)';
    syncTextBindings();
  });

  inputMsg.addEventListener('input', () => {
    const val = inputMsg.value;
    if (val.trim() === TEMPLATES[state.tpl].text.trim()) {
      state.msg = '';
    } else {
      state.msg = val;
    }
    syncTextBindings();
  });

  $$('#template-picker .chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.tpl = btn.dataset.tpl;
      state.msg = '';
      inputMsg.value = TEMPLATES[state.tpl].text;
      syncTextBindings();
      playChime('soft');
    });
  });

  function selectTrack(trackId) {
    if (!Object.prototype.hasOwnProperty.call(TRACK_LABELS, trackId)) return;
    state.track = trackId;
    syncTextBindings();
    if (state.audioUnlocked) {
      startMelody(true);
    }
  }

  $$('.track-btn').forEach((btn) => {
    btn.addEventListener('click', () => selectTrack(btn.dataset.track));
  });

  $$('#builder-track-picker .chip').forEach((btn) => {
    btn.addEventListener('click', () => selectTrack(btn.dataset.track));
  });

  let copyResetTimer = null;
  btnCopy.addEventListener('click', async () => {
    const url = buildShareUrl();
    let copied = false;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(url);
        copied = true;
      } catch {
        copied = false;
      }
    }
    if (!copied) {
      const urlInput = $('#share-url-output');
      urlInput.focus();
      urlInput.select();
      try {
        copied = document.execCommand('copy');
      } catch {
        copied = false;
      }
    }

    btnCopy.textContent = copied ? 'Copied!' : 'Select & Copy';
    btnCopy.classList.toggle('copied', copied);
    clearTimeout(copyResetTimer);
    copyResetTimer = setTimeout(() => {
      btnCopy.textContent = 'Copy Link';
      btnCopy.classList.remove('copied');
    }, 2000);
  });

  /* =========================================================
     WIRE UP NAVIGATION & AUDIO CONTROLS
     ========================================================= */
  $('#btn-open').addEventListener('click', () => {
    ensureAudio();
    state.audioUnlocked = true;
    state.isMuted = false;
    // Also request iOS DeviceMotion permission cleanly on this gesture so snow globe shake works seamlessly
    if (typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function') {
      DeviceMotionEvent.requestPermission()
        .then((res) => { if (res === 'granted') attachDeviceMotion(); })
        .catch(() => {});
    }
    playChime('open');
    goToStage(2);
    updateAudioUI();
  });

  $('#btn-to-cards').addEventListener('click', () => {
    playChime('open');
    goToStage(3);
  });

  if ($('#btn-to-history')) {
    $('#btn-to-history').addEventListener('click', () => {
      playChime('soft');
      goToStage(4);
    });
  }

  $('#btn-to-globe').addEventListener('click', () => {
    playChime('open');
    goToStage(5);
    if (!state.isPlaying && !state.isMuted) startMelody(false);
  });

  $('#btn-to-letter').addEventListener('click', () => {
    playChime('open');
    goToStage(6);
  });

  $('#global-audio-btn').addEventListener('click', toggleMute);
  if ($('#music-toggle-btn')) {
    $('#music-toggle-btn').addEventListener('click', toggleMute);
  }

  $$('.progress-dots .dot').forEach((dot) => {
    dot.addEventListener('click', () => {
      const step = Number(dot.dataset.step);
      if (step <= state.highestStage || step === state.stage) {
        goToStage(step);
      }
    });
  });

  /* =========================================================
     FULL-VIEWPORT STARRY SNOWY BACKDROP CANVAS
     ========================================================= */
  const skyCanvas = $('#sky-canvas');
  const skyCtx = skyCanvas.getContext('2d');
  let stars = [];
  let skySnow = [];

  function resizeSkyCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    skyCanvas.width = w * dpr;
    skyCanvas.height = h * dpr;
    skyCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const starCount = Math.min(95, Math.floor((w * h) / 14000));
    stars = Array.from({ length: starCount }, () => ({
      x: Math.random() * w,
      y: Math.random() * h * 0.78,
      r: 0.7 + Math.random() * 1.4,
      phase: Math.random() * Math.PI * 2,
      warm: Math.random() > 0.7
    }));

    const snowCount = prefersReducedMotion ? 22 : Math.min(68, Math.floor(w / 18));
    skySnow = Array.from({ length: snowCount }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: 1 + Math.random() * 2.1,
      vy: 0.25 + Math.random() * 0.65,
      vx: (Math.random() - 0.5) * 0.25,
      alpha: 0.16 + Math.random() * 0.38,
      phase: Math.random() * Math.PI * 2
    }));
  }

  function frame(t) {
    const w = window.innerWidth;
    const h = window.innerHeight;

    skyCtx.clearRect(0, 0, w, h);

    // Subtle warm distant glow behind the postcard stage
    const glow = skyCtx.createRadialGradient(w * 0.5, h * 0.45, 20, w * 0.5, h * 0.45, Math.max(w, h) * 0.48);
    glow.addColorStop(0, 'rgba(245, 193, 108, 0.06)');
    glow.addColorStop(1, 'rgba(13, 19, 26, 0)');
    skyCtx.fillStyle = glow;
    skyCtx.fillRect(0, 0, w, h);

    for (const s of stars) {
      const twinkle = prefersReducedMotion ? 0.55 : 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(t * 0.0014 + s.phase));
      skyCtx.beginPath();
      skyCtx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      skyCtx.fillStyle = s.warm
        ? `rgba(245, 193, 108, ${twinkle * 0.72})`
        : `rgba(248, 244, 236, ${twinkle * 0.62})`;
      skyCtx.fill();
    }

    for (const f of skySnow) {
      if (!prefersReducedMotion) {
        f.y += f.vy;
        f.x += f.vx + Math.sin(t * 0.0007 + f.phase) * 0.18;
      }
      if (f.y > h + 6) { f.y = -4; f.x = Math.random() * w; }
      if (f.x < -6) f.x = w + 4;
      if (f.x > w + 6) f.x = -4;

      skyCtx.beginPath();
      skyCtx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      skyCtx.fillStyle = `rgba(248, 244, 236, ${f.alpha})`;
      skyCtx.fill();
    }

    try {
      animateCarolCanvas(t);
      animateHappyCanvas();
      animateReelFxCanvas(t);
      animateSnowGlobe(t);
      animatePetals();
    } catch (err) {
      // Keep animation loop alive even if an individual effect errors
      console.error('Animation loop error:', err);
    }
    requestAnimationFrame(frame);
  }

  /* =========================================================
     STAGE 3: HAPPY CHRISTMAS GOLDEN SPARKLE BURST CANVAS
     ========================================================= */
  const happyCanvas = $('#happy-canvas');
  const happyCtx = happyCanvas ? happyCanvas.getContext('2d') : null;
  let happySparks = [];

  function resizeHappyCanvas() {
    if (!happyCanvas) return;
    const rect = happyCanvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(rect.width || window.innerWidth));
    const h = Math.max(1, Math.round(rect.height || window.innerHeight));
    happyCanvas.width = w * dpr;
    happyCanvas.height = h * dpr;
    happyCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function spawnHappyBurst() {
    if (!happyCanvas) return;
    const w = happyCanvas.clientWidth || window.innerWidth;
    const h = happyCanvas.clientHeight || window.innerHeight;
    const colors = ['#f5d184', '#fff9ef', '#ffcf6e', '#e8a838', '#f5a8a0'];
    happySparks = Array.from({ length: 58 }, (_, i) => {
      const a = (Math.PI * 2 * i) / 58 + (Math.random() - 0.5) * 0.3;
      const spd = 1.4 + Math.random() * 3.8;
      return {
        x: w / 2,
        y: h * 0.44,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 0.6,
        r: 1.5 + Math.random() * 2.6,
        life: 1,
        decay: 0.008 + Math.random() * 0.008,
        color: colors[Math.floor(Math.random() * colors.length)]
      };
    });
  }

  function animateHappyCanvas() {
    if (!happyCanvas || !happyCtx || state.stage !== 3) return;
    const w = happyCanvas.clientWidth || window.innerWidth;
    const h = happyCanvas.clientHeight || window.innerHeight;
    if (happyCanvas.width < 10) resizeHappyCanvas();

    happyCtx.clearRect(0, 0, w, h);

    if (!prefersReducedMotion && Math.random() < 0.14 && happySparks.length < 70) {
      happySparks.push({
        x: Math.random() * w,
        y: Math.random() * h * 0.75,
        vx: (Math.random() - 0.5) * 0.35,
        vy: -0.35 - Math.random() * 0.55,
        r: 1.2 + Math.random() * 2,
        life: 0.9,
        decay: 0.008,
        color: Math.random() > 0.35 ? '#f5d184' : '#ffffff'
      });
    }

    happySparks = happySparks.filter((s) => s.life > 0.02);
    for (const s of happySparks) {
      s.x += s.vx;
      s.y += s.vy;
      s.vx *= 0.99;
      s.vy += 0.014;
      s.life -= s.decay;
      happyCtx.globalAlpha = Math.max(0, s.life);
      happyCtx.fillStyle = s.color;
      happyCtx.beginPath();
      happyCtx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      happyCtx.fill();
    }
    happyCtx.globalAlpha = 1;
  }

  window.addEventListener('resize', () => {
    resizeSkyCanvas();
    if (typeof resizeCarolCanvas === 'function') resizeCarolCanvas();
    if (typeof resizeHappyCanvas === 'function') resizeHappyCanvas();
    if (typeof resizeReelFxCanvas === 'function') resizeReelFxCanvas();
    if (typeof resizeSgCanvases === 'function') resizeSgCanvases();
    if (petals.length) resizePetalCanvas();
  });

  // Boot
  syncTextBindings();
  updateDeck();
  resizeSkyCanvas();
  requestAnimationFrame(frame);
})();
