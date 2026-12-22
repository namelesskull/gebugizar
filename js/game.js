(() => {
  'use strict';

  // ------------------------------------------------------------------ constants

  const DURATION = 45;
  const COMBO_WINDOW = 2.6;
  const COMBO_STEP = 4;
  const MAX_MULT = 5;
  const MAX_ACTIVE = 3;
  const SPAWN_FROM = 0.78;
  const SPAWN_TO = 0.4;
  const UP_FROM = 1.25;
  const UP_TO = 0.72;
  const FIRST_SPAWN_DELAY = 0.38;
  const GOLD_FROM = 2;
  const BOMB_FROM = 5;
  const GOLD_CHANCE = 0.14;
  const BOMB_CHANCE = 0.14;
  const TAU = Math.PI * 2;
  const INK = '#0e2433';
  const FACE_URL = 'assets/izar-face.png';
  const STORE_BEST = 'gebugizar.best.v1';
  const STORE_MUTED = 'gebugizar.muted.v1';
  const REDUCED_MOTION = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  const KEY_INDEX = {
    Digit1: 0, Digit2: 1, Digit3: 2,
    Digit4: 3, Digit5: 4, Digit6: 5,
    Digit7: 6, Digit8: 7, Digit9: 8,
    Numpad1: 0, Numpad2: 1, Numpad3: 2,
    Numpad4: 3, Numpad5: 4, Numpad6: 5,
    Numpad7: 6, Numpad8: 7, Numpad9: 8,
    KeyQ: 0, KeyW: 1, KeyE: 2,
    KeyA: 3, KeyS: 4, KeyD: 5,
    KeyZ: 6, KeyX: 7, KeyC: 8,
  };

  const TIERS = [
    { min: 3400, tier: 'legend', name: 'LEGENDA GEBUG', note: 'Gila, tangannya kayak kilat. Izar langsung kapok nongol.' },
    { min: 2000, tier: 'gold', name: 'RAJA GEBUG', note: 'Jago banget! Sedikit lagi masuk legenda.' },
    { min: 1200, tier: 'silver', name: 'TANGAN KILAT', note: 'Tangannya udah panas. Terus asah kombo.' },
    { min: 550, tier: 'bronze', name: 'TUKANG PUKUL', note: 'Lumayan! Kombo panjang bikin skor ngebut.' },
    { min: 0, tier: 'rookie', name: 'MASIH GUGUP', note: 'Izar masih sering lolos. Tarik napas, terus gebug lagi.' },
  ];
  const ZERO_NOTE = 'Belum ada Izar yang kena. Tenang, Izar juga belum siap-siap.';

  const CROWN_SVG = `
    <svg class="mole__crown" viewBox="0 0 44 34" aria-hidden="true">
      <path d="M5 28 2 8l10.5 7.5L22 3l9.5 12.5L42 8l-3 20z" fill="#ffd23f" stroke="#0e2433" stroke-width="3.6" stroke-linejoin="round"/>
      <circle cx="22" cy="20" r="3.2" fill="#ff5a3c" stroke="#0e2433" stroke-width="2"/>
      <circle cx="12" cy="22" r="2.2" fill="#4fd6c8" stroke="#0e2433" stroke-width="1.8"/>
      <circle cx="32" cy="22" r="2.2" fill="#4fd6c8" stroke="#0e2433" stroke-width="1.8"/>
    </svg>`;

  const FUSE_SVG = `
    <svg class="mole__fuse" viewBox="0 0 44 46" aria-hidden="true">
      <path d="M6 44c2-14 16-10 20-24 2-8 6-10 8-12" fill="none" stroke="#0e2433" stroke-width="7" stroke-linecap="round"/>
      <path d="M6 44c2-14 16-10 20-24 2-8 6-10 8-12" fill="none" stroke="#f6d8a6" stroke-width="3" stroke-linecap="round"/>
      <g class="mole__spark">
        <path d="M35 1l2.3 4.9 5.2.7-3.8 3.6.9 5.2-4.6-2.5-4.6 2.5.9-5.2-3.8-3.6 5.2-.7z" fill="#ffe066" stroke="#0e2433" stroke-width="2.4" stroke-linejoin="round"/>
        <circle cx="35" cy="8.6" r="2.2" fill="#ff8a2b"/>
      </g>
    </svg>`;

  const MARK_SVG = `
    <svg class="mole__mark" viewBox="0 0 32 32" aria-hidden="true">
      <path d="M16 1.5 19.2 9.6 26.6 5.4 22.4 12.8 30.5 16l-8.1 3.2 4.2 7.4-7.4-4.2L16 30.5l-3.2-8.1-7.4 4.2 4.2-7.4L1.5 16l8.1-3.2-4.2-7.4 7.4 4.2z" fill="#ff5a3c" stroke="#0e2433" stroke-width="2.6" stroke-linejoin="round"/>
      <circle cx="16" cy="16" r="3.4" fill="#fff4d8" stroke="#0e2433" stroke-width="1.8"/>
    </svg>`;

  // ------------------------------------------------------------------ helpers

  const $ = (id) => document.getElementById(id);
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const rand = (min, max) => min + Math.random() * (max - min);
  const pick = (list) => list[Math.floor(Math.random() * list.length)];

  function readStore(key, fallback) {
    try {
      const value = window.localStorage.getItem(key);
      return value === null ? fallback : value;
    } catch (err) {
      return fallback;
    }
  }

  function writeStore(key, value) {
    try {
      window.localStorage.setItem(key, String(value));
    } catch (err) {
      // Storage can be blocked; the game still works without persistence.
    }
  }

  function retrigger(el, cls) {
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
  }

  // ------------------------------------------------------------------ dom

  const stage = $('stage');
  const canvas = $('fx');
  const fxCtx = canvas.getContext('2d');
  const field = $('field');
  const soundBtn = $('soundBtn');
  const pauseBtn = $('pauseBtn');
  const scoreValueEl = $('scoreValue');
  const hudBestEl = $('hudBest');
  const timerCard = $('timerCard');
  const timeValueEl = $('timeValue');
  const timeFillEl = $('timeFill');
  const comboCard = $('comboCard');
  const comboValueEl = $('comboValue');
  const comboFillEl = $('comboFill');
  const comboHintEl = $('comboHint');
  const startBtn = $('startBtn');
  const menuBestEl = $('menuBest');
  const pauseOverlay = $('pauseOverlay');
  const resumeBtn = $('resumeBtn');
  const restartBtn = $('restartBtn');
  const overOverlay = $('overOverlay');
  const newBestBadge = $('newBestBadge');
  const overNoteEl = $('overNote');
  const finalScoreEl = $('finalScore');
  const finalHitsEl = $('finalHits');
  const finalComboEl = $('finalCombo');
  const tierEl = $('tier');
  const tierNameEl = $('tierName');
  const finalBestEl = $('finalBest');
  const retryBtn = $('retryBtn');
  const homeBtn = $('homeBtn');
  const splashEl = $('splash');
  const malletEl = $('mallet');

  function show(el, visible) {
    el.hidden = !visible;
  }

  function focusEl(el) {
    if (!el) return;
    try {
      el.focus({ preventScroll: true });
    } catch (err) {
      el.focus();
    }
  }

  function blurFocus() {
    const active = document.activeElement;
    if (active && active !== document.body && typeof active.blur === 'function') active.blur();
  }

  // ------------------------------------------------------------------ sound

  const Sound = (() => {
    let audio = null;
    let master = null;
    let muted = readStore(STORE_MUTED, '0') === '1';
    const LEVEL = 0.55;

    function ensure() {
      if (!audio) {
        const Ctor = window.AudioContext || window.webkitAudioContext;
        if (!Ctor) return null;
        try {
          audio = new Ctor();
          master = audio.createGain();
          master.gain.value = muted ? 0 : LEVEL;
          master.connect(audio.destination);
        } catch (err) {
          audio = null;
          master = null;
          return null;
        }
      }
      if (audio.state === 'suspended') {
        audio.resume().catch(() => {});
      }
      return audio;
    }

    function setMuted(next) {
      muted = !!next;
      if (master && audio) {
        const now = audio.currentTime;
        master.gain.cancelScheduledValues(now);
        master.gain.setTargetAtTime(muted ? 0 : LEVEL, now, 0.015);
      }
    }

    function tone({ freq, to = freq, dur = 0.15, delay = 0, vol = 0.2, type = 'sine', attack = 0.006 }) {
      const c = ensure();
      if (!c || muted) return;
      const t0 = c.currentTime + delay;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(1, freq), t0);
      if (to !== freq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t0 + dur);
      }
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t0 + attack);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain);
      gain.connect(master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.03);
    }

    function noise({ dur = 0.1, vol = 0.1, delay = 0, from = 1000, to = from, q = 1, type = 'bandpass' }) {
      const c = ensure();
      if (!c || muted) return;
      const t0 = c.currentTime + delay;
      const frames = Math.max(1, Math.ceil(c.sampleRate * dur));
      const buffer = c.createBuffer(1, frames, c.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < frames; i += 1) data[i] = Math.random() * 2 - 1;
      const src = c.createBufferSource();
      src.buffer = buffer;
      const filter = c.createBiquadFilter();
      filter.type = type;
      filter.Q.value = q;
      filter.frequency.setValueAtTime(Math.max(20, from), t0);
      if (to !== from) filter.frequency.exponentialRampToValueAtTime(Math.max(20, to), t0 + dur);
      const gain = c.createGain();
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t0 + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      src.start(t0);
      src.stop(t0 + dur + 0.02);
    }

    function click() {
      tone({ freq: 660, to: 880, dur: 0.055, vol: 0.07, type: 'sine' });
    }

    function hit(mult = 1) {
      const boost = 1 + (mult - 1) * 0.06;
      tone({ freq: 172 * boost, to: 50, dur: 0.2, vol: 0.34, type: 'sine' });
      tone({ freq: 240 * boost, to: 110, dur: 0.07, vol: 0.14, type: 'triangle' });
      noise({ dur: 0.14, vol: 0.2, from: 800, to: 200, q: 0.8, type: 'lowpass' });
    }

    function gold() {
      hit(1);
      [880, 1174.66, 1318.51, 1760].forEach((freq, index) => {
        tone({ freq, dur: 0.16, vol: 0.1, type: 'triangle', delay: 0.03 + index * 0.055 });
      });
      tone({ freq: 2637, dur: 0.22, vol: 0.04, type: 'sine', delay: 0.2 });
    }

    function bomb() {
      tone({ freq: 112, to: 36, dur: 0.34, vol: 0.4, type: 'sine' });
      tone({ freq: 76, to: 42, dur: 0.22, vol: 0.14, type: 'square' });
      tone({ freq: 320, to: 92, dur: 0.36, vol: 0.1, type: 'sawtooth', delay: 0.03 });
      noise({ dur: 0.3, vol: 0.26, from: 520, to: 90, q: 0.7, type: 'lowpass' });
    }

    function comboUp() {
      tone({ freq: 783.99, dur: 0.09, vol: 0.1, type: 'triangle' });
      tone({ freq: 1046.5, dur: 0.14, vol: 0.11, type: 'triangle', delay: 0.07 });
    }

    function miss() {
      noise({ dur: 0.09, vol: 0.075, from: 1700, to: 420, q: 0.9 });
    }

    function tick() {
      tone({ freq: 880, dur: 0.05, vol: 0.075, type: 'triangle' });
    }

    function start() {
      [392, 523.25, 659.25, 783.99].forEach((freq, index) => {
        tone({ freq, dur: 0.14, vol: 0.1, type: 'triangle', delay: index * 0.06 });
      });
    }

    function win() {
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, index) => {
        tone({ freq, dur: 0.28, vol: 0.1, type: 'triangle', delay: 0.1 + index * 0.09 });
      });
      tone({ freq: 1567.98, dur: 0.5, vol: 0.06, type: 'sine', delay: 0.48 });
    }

    function over(isBest) {
      if (isBest) {
        win();
        return;
      }
      [659.25, 523.25, 392, 329.63].forEach((freq, index) => {
        tone({ freq, dur: 0.2, vol: 0.09, type: 'triangle', delay: 0.08 + index * 0.11 });
      });
      tone({ freq: 196, to: 130, dur: 0.4, vol: 0.08, type: 'sine', delay: 0.5 });
    }

    return {
      ensure,
      isMuted: () => muted,
      setMuted,
      toggle() {
        setMuted(!muted);
        return muted;
      },
      click,
      hit,
      gold,
      bomb,
      comboUp,
      miss,
      tick,
      start,
      over,
    };
  })();

  // ------------------------------------------------------------------ state

  let state = 'menu'; // menu | playing | paused | gameover
  let best = Math.max(0, parseInt(readStore(STORE_BEST, '0'), 10) || 0);
  let cssW = 1;
  let cssH = 1;
  let unit = 1;
  let dpr = 1;

  let score = 0;
  let streak = 0;
  let comboTimer = 0;
  let maxMult = 1;
  let hits = 0;
  let bombsHit = 0;
  let elapsed = 0;
  let timeLeft = DURATION;
  let spawnTimer = FIRST_SPAWN_DELAY;
  let firstSpawn = true;
  let lastHole = -1;
  let lastTickSec = DURATION;
  let newBest = false;

  let idleTimer = 0.35;
  let lastIdleHole = -1;

  let shake = 0;
  let flash = 0;
  let particles = [];
  let popups = [];

  let lastFrame = performance.now();

  const pointer = { x: 0, y: 0, inside: false, overButton: false, ready: false };
  const malletPos = { x: 0, y: 0, tx: 0, ty: 0, lean: 0 };
  let malletSize = 128;
  let malletKeyMode = false;
  let touchHideAt = 0;

  const slots = [];

  // ------------------------------------------------------------------ field

  function buildField() {
    const tuft = '<path d="M2 20C1 12 5 5 9 1c0 6 1 12 3 19zM11 20c1-7 5-12 11-14-2 5-3 10-3 14z"/>';
    field.innerHTML = '';
    for (let i = 0; i < 9; i += 1) {
      const cell = document.createElement('div');
      cell.className = 'cell';
      cell.dataset.index = String(i);
      cell.innerHTML = `
        <div class="hole" data-type="regular">
          <svg class="hole__tuft hole__tuft--l" viewBox="0 0 24 20" aria-hidden="true">${tuft}</svg>
          <svg class="hole__tuft hole__tuft--r" viewBox="0 0 24 20" aria-hidden="true">${tuft}</svg>
          <div class="hole__mound"></div>
          <div class="hole__pit"></div>
          <div class="hole__mask">
            <div class="mole">
              <span class="mole__halo"></span>
              <img class="mole__face" src="${FACE_URL}" alt="" draggable="false">
              ${CROWN_SVG}${FUSE_SVG}${MARK_SVG}
            </div>
          </div>
          <div class="hole__lip"></div>
        </div>`;
      field.appendChild(cell);
      slots.push({
        cell,
        hole: cell.querySelector('.hole'),
        type: 'regular',
        state: 'idle', // idle | up | down
        t: 0,
        duration: 1,
      });
    }
  }

  function clearField() {
    for (const slot of slots) {
      slot.state = 'idle';
      slot.t = 0;
      slot.duration = 1;
      slot.type = 'regular';
      slot.hole.dataset.type = 'regular';
      slot.hole.classList.remove('is-up', 'is-fast', 'is-whacked');
    }
  }

  function spawnMole(slot, type, duration) {
    slot.type = type;
    slot.state = 'up';
    slot.t = 0;
    slot.duration = duration;
    slot.hole.dataset.type = type;
    slot.hole.classList.remove('is-fast', 'is-whacked');
    slot.hole.classList.add('is-up');
  }

  function retractSlot(slot) {
    slot.state = 'down';
    slot.t = 0;
    slot.hole.classList.remove('is-up');
    slot.hole.classList.add('is-fast');
  }

  function updateSlots(dt) {
    for (const slot of slots) {
      if (slot.state === 'up') {
        slot.t += dt;
        if (slot.t >= slot.duration) retractSlot(slot);
      } else if (slot.state === 'down') {
        slot.t += dt;
        if (slot.t >= 0.13) {
          slot.state = 'idle';
          slot.t = 0;
          slot.hole.classList.remove('is-fast', 'is-whacked');
        }
      }
    }
  }

  function updateIdle(dt) {
    idleTimer -= dt;
    if (idleTimer > 0) return;
    const active = slots.filter((slot) => slot.state === 'up').length;
    if (active < 2) {
      // Keep the peeking show to the two rows visible behind the menu.
      const free = [];
      for (let i = 0; i < 6; i += 1) {
        if (slots[i].state === 'idle' && i !== lastIdleHole) free.push(i);
      }
      if (free.length) {
        const index = pick(free);
        spawnMole(slots[index], 'regular', rand(1.5, 2.2));
        lastIdleHole = index;
      }
    }
    idleTimer = rand(0.6, 1.1);
  }

  function pickHole() {
    const free = [];
    for (let i = 0; i < slots.length; i += 1) {
      if (slots[i].state === 'idle' && i !== lastHole) free.push(i);
    }
    if (free.length) return pick(free);
    for (let i = 0; i < slots.length; i += 1) {
      if (slots[i].state === 'idle') return i;
    }
    return -1;
  }

  function updateSpawner(dt) {
    spawnTimer -= dt;
    if (spawnTimer > 0) return;

    const active = slots.filter((slot) => slot.state === 'up');
    if (active.length >= MAX_ACTIVE) {
      spawnTimer = 0.1;
      return;
    }

    const t = clamp(elapsed / DURATION, 0, 1);
    let type = 'regular';
    if (!firstSpawn) {
      const roll = Math.random();
      const bombsUp = active.some((slot) => slot.type === 'bomb');
      const goldsUp = active.some((slot) => slot.type === 'gold');
      if (elapsed >= BOMB_FROM && roll < BOMB_CHANCE && !bombsUp) type = 'bomb';
      else if (elapsed >= GOLD_FROM && roll < BOMB_CHANCE + GOLD_CHANCE && !goldsUp) type = 'gold';
    }

    const index = pickHole();
    if (index < 0) {
      spawnTimer = 0.1;
      return;
    }

    const baseUp = lerp(UP_FROM, UP_TO, t);
    const factor = type === 'bomb' ? 0.86 : type === 'gold' ? 0.92 : 1;
    spawnMole(slots[index], type, baseUp * factor);
    lastHole = index;
    firstSpawn = false;

    const baseInterval = lerp(SPAWN_FROM, SPAWN_TO, t);
    spawnTimer = Math.max(0.18, baseInterval * rand(0.9, 1.1));
  }

  // ------------------------------------------------------------------ tiers & score helpers

  function tierFor(value) {
    return TIERS.find((item) => value >= item.min) || TIERS[TIERS.length - 1];
  }

  function multiplier() {
    return Math.min(MAX_MULT, 1 + Math.floor(streak / COMBO_STEP));
  }

  function refreshBestUI() {
    hudBestEl.textContent = String(best);
    menuBestEl.textContent = String(best);
    finalBestEl.textContent = String(best);
  }

  function syncScoreUI(mode) {
    scoreValueEl.textContent = String(score);
    if (mode === 'pop') retrigger(scoreValueEl, 'is-pop');
    else if (mode === 'hurt') retrigger(scoreValueEl, 'is-hurt');
    else scoreValueEl.classList.remove('is-pop', 'is-hurt');
  }

  function syncTimerUI() {
    const secs = Math.max(0, Math.ceil(timeLeft));
    const text = String(secs);
    if (timeValueEl.textContent !== text) timeValueEl.textContent = text;
    timeFillEl.style.width = `${(clamp(timeLeft / DURATION, 0, 1) * 100).toFixed(2)}%`;
    timerCard.classList.toggle('is-low', state === 'playing' && timeLeft > 0 && timeLeft <= 10);
  }

  function syncComboMeter() {
    const pct = streak > 0 ? clamp(comboTimer / COMBO_WINDOW, 0, 1) * 100 : 0;
    comboFillEl.style.width = `${pct.toFixed(1)}%`;
  }

  function syncComboUI(opts = {}) {
    const mult = multiplier();
    comboValueEl.textContent = `x${mult}`;
    comboCard.classList.toggle('is-active', mult > 1);
    comboCard.classList.toggle('is-max', mult >= MAX_MULT);
    syncComboMeter();
    if (mult >= MAX_MULT) {
      comboHintEl.textContent = 'KOMBO MAKSIMAL!';
    } else {
      const need = COMBO_STEP - (streak % COMBO_STEP);
      comboHintEl.textContent = `${need} pukulan lagi ke x${mult + 1}`;
    }
    if (opts.pop) retrigger(comboCard, 'is-pop');
    if (opts.hot) retrigger(comboCard, 'is-hot');
  }

  // ------------------------------------------------------------------ fx coordinates

  function origin() {
    const rect = stage.getBoundingClientRect();
    return { x: rect.left + stage.clientLeft, y: rect.top + stage.clientTop };
  }

  function pointFromEvent(event) {
    const o = origin();
    return { x: event.clientX - o.x, y: event.clientY - o.y };
  }

  function elementCenter(el) {
    const o = origin();
    const rect = el.getBoundingClientRect();
    return { x: rect.left - o.x + rect.width / 2, y: rect.top - o.y + rect.height / 2 };
  }

  function holeFxPoint(index) {
    const o = origin();
    const rect = slots[index].hole.getBoundingClientRect();
    const top = rect.top - o.y;
    return {
      x: rect.left - o.x + rect.width / 2,
      top,
      h: rect.height,
      w: rect.width,
      headY: top - rect.height * 0.04,
      popY: top - rect.height * 0.56,
    };
  }

  // ------------------------------------------------------------------ game flow

  function triggerSplash() {
    splashEl.classList.remove('is-show');
    void splashEl.offsetWidth;
    splashEl.classList.add('is-show');
  }

  function startGame() {
    Sound.ensure();
    blurFocus();
    state = 'playing';
    stage.dataset.state = 'playing';

    score = 0;
    streak = 0;
    comboTimer = 0;
    maxMult = 1;
    hits = 0;
    bombsHit = 0;
    elapsed = 0;
    timeLeft = DURATION;
    spawnTimer = FIRST_SPAWN_DELAY;
    firstSpawn = true;
    lastHole = -1;
    lastTickSec = DURATION;
    newBest = false;
    shake = 0;
    flash = 0;
    particles = [];
    popups = [];

    clearField();
    show(pauseOverlay, false);
    show(overOverlay, false);
    pauseBtn.classList.remove('is-paused');
    pauseBtn.setAttribute('aria-label', 'Jeda');
    pauseBtn.title = 'Jeda (P)';
    timerCard.classList.remove('is-low');

    syncScoreUI();
    syncTimerUI();
    syncComboUI();

    malletKeyMode = false;
    touchHideAt = 0;
    malletPos.x = pointer.x;
    malletPos.y = pointer.y;
    malletPos.tx = pointer.x;
    malletPos.ty = pointer.y;
    malletPos.lean = 0;
    malletEl.classList.remove('is-slam');

    triggerSplash();
    Sound.start();
  }

  function pauseGame() {
    if (state !== 'playing') return;
    state = 'paused';
    stage.dataset.state = 'paused';
    pauseBtn.classList.add('is-paused');
    pauseBtn.setAttribute('aria-label', 'Lanjutkan permainan');
    pauseBtn.title = 'Lanjut (P)';
    timerCard.classList.remove('is-low');
    malletEl.classList.remove('is-visible', 'is-slam');
    touchHideAt = 0;
    show(pauseOverlay, true);
    Sound.click();
    focusEl(resumeBtn);
  }

  function resumeGame() {
    if (state !== 'paused') return;
    state = 'playing';
    stage.dataset.state = 'playing';
    pauseBtn.classList.remove('is-paused');
    pauseBtn.setAttribute('aria-label', 'Jeda');
    pauseBtn.title = 'Jeda (P)';
    timerCard.classList.toggle('is-low', timeLeft > 0 && timeLeft <= 10);
    show(pauseOverlay, false);
    blurFocus();
    Sound.click();
  }

  function goMenu() {
    state = 'menu';
    stage.dataset.state = 'menu';
    clearField();
    show(pauseOverlay, false);
    show(overOverlay, false);
    pauseBtn.classList.remove('is-paused');
    pauseBtn.setAttribute('aria-label', 'Jeda');
    pauseBtn.title = 'Jeda (P)';
    malletEl.classList.remove('is-visible', 'is-slam');
    malletKeyMode = false;
    touchHideAt = 0;
    particles = [];
    popups = [];
    shake = 0;
    flash = 0;
    idleTimer = 0.35;
    lastIdleHole = -1;
    refreshBestUI();
    blurFocus();
    Sound.click();
  }

  function endGame() {
    if (state !== 'playing') return;
    state = 'gameover';
    stage.dataset.state = 'gameover';
    timeLeft = 0;

    for (const slot of slots) {
      if (slot.state !== 'idle') {
        slot.state = 'down';
        slot.t = 0;
        slot.hole.classList.remove('is-up');
        slot.hole.classList.add('is-fast');
      }
    }

    timerCard.classList.remove('is-low');
    timeValueEl.textContent = '0';
    timeFillEl.style.width = '0%';
    malletEl.classList.remove('is-visible', 'is-slam');
    touchHideAt = 0;

    const previousBest = best;
    if (score > best) {
      best = score;
      writeStore(STORE_BEST, best);
    }
    newBest = score > previousBest && score > 0;

    const tier = tierFor(score);
    tierEl.dataset.tier = tier.tier;
    tierNameEl.textContent = tier.name;
    overNoteEl.textContent = score === 0 ? ZERO_NOTE : tier.note;
    finalScoreEl.textContent = String(score);
    finalHitsEl.textContent = String(hits);
    finalComboEl.textContent = `x${maxMult}`;
    refreshBestUI();
    newBestBadge.hidden = !newBest;

    show(overOverlay, true);
    Sound.over(newBest);
    if (newBest) spawnConfetti();
    focusEl(retryBtn);
  }

  // ------------------------------------------------------------------ whacking

  function whackAt(index, point) {
    if (state !== 'playing') return null;
    const slot = slots[index];
    if (!slot) return null;
    if (slot.state === 'up') return hitSlot(slot, index);
    return registerMiss(point || holeFxPoint(index));
  }

  function hitSlot(slot, index) {
    const fx = holeFxPoint(index);
    const beforeMult = multiplier();
    const isBomb = slot.type === 'bomb';
    const isGold = slot.type === 'gold';
    const hitX = fx.x;
    const hitY = fx.headY;

    retractSlot(slot);
    retrigger(slot.hole, 'is-whacked');

    if (isBomb) {
      const prev = score;
      score = Math.max(0, score - 20);
      const loss = prev - score;
      streak = 0;
      comboTimer = 0;
      bombsHit += 1;
      syncScoreUI('hurt');
      syncComboUI();
      addPopup(fx.x, fx.popY, 'NGAMBEK!', '#ffe1c9', unit * 15);
      if (loss > 0) addPopup(fx.x, fx.popY + unit * 33, `-${loss}`, '#ff6b52', unit * 34, { delay: 0.02 });
      burst(hitX, hitY, ['#ff5a3c', '#ff9f2e', '#fff4d8', '#ffd23f'], 16);
      addRing(hitX, hitY, '#ff6b4a', unit * 46);
      flash = 1;
      shakeStage();
      Sound.bomb();
      return 'bomb';
    }

    const base = isGold ? 30 : 10;
    streak += 1;
    comboTimer = COMBO_WINDOW;
    const mult = multiplier();
    maxMult = Math.max(maxMult, mult);
    const gain = base * mult;
    score += gain;
    hits += 1;
    const raised = mult > beforeMult;

    syncScoreUI('pop');
    syncComboUI({ pop: true, hot: raised });

    const colors = isGold
      ? ['#ffd23f', '#fff3b0', '#ff9f2e', '#ffffff']
      : ['#ffd23f', '#fff4d8', '#4fd6c8', '#ff8f75'];
    burst(hitX, hitY, colors, isGold ? 22 : 10);
    addRing(hitX, hitY, isGold ? '#ffd23f' : '#fff4d8', unit * (isGold ? 42 : 28));

    if (isGold) {
      addPopup(fx.x, fx.popY - unit * 27, 'IZAR EMAS!', '#ffe066', unit * 14);
      addPopup(fx.x, fx.popY + unit * 6, `+${gain}`, '#fff3b0', unit * 38);
      Sound.gold();
    } else {
      addPopup(fx.x, fx.popY, `+${gain}`, '#ffe066', unit * (gain >= 100 ? 34 : 30));
      Sound.hit(mult);
    }

    if (raised) {
      const anchor = elementCenter(comboValueEl);
      addPopup(anchor.x, anchor.y - unit * 4, `x${mult}!`, '#fff3b0', unit * 24, { delay: 0.07, life: 0.75 });
      Sound.comboUp();
    }
    return isGold ? 'gold' : 'hit';
  }

  function registerMiss(pos) {
    const hadStreak = streak > 0;
    if (hadStreak) {
      streak = 0;
      comboTimer = 0;
      syncComboUI();
      addPopup(pos.x, pos.y - unit * 26, 'MELESET', '#fff4d8', unit * 19, { life: 0.7 });
    }
    spawnPuff(pos.x, pos.y, hadStreak ? 4 : 2, '#fff4d8');
    Sound.miss();
    return 'miss';
  }

  // ------------------------------------------------------------------ fx

  function burst(x, y, colors, count) {
    const total = REDUCED_MOTION ? Math.max(3, Math.round(count * 0.4)) : count;
    for (let i = 0; i < total; i += 1) {
      const angle = rand(0, TAU);
      const speed = rand(130, 360) * unit;
      const life = rand(0.45, 0.8);
      particles.push({
        kind: i % 3 === 0 ? 'star' : 'dot',
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 80 * unit,
        g: 760 * unit,
        drag: 2.1,
        life,
        maxLife: life,
        size: rand(4, 8) * unit,
        color: pick(colors),
        rot: rand(0, TAU),
        vr: rand(-9, 9),
        sway: 0,
        phase: 0,
        delay: 0,
      });
    }
  }

  function addRing(x, y, color, size) {
    if (REDUCED_MOTION) return;
    particles.push({
      kind: 'ring',
      x,
      y,
      vx: 0,
      vy: 0,
      g: 0,
      drag: 0,
      life: 0.32,
      maxLife: 0.32,
      size,
      color,
      rot: 0,
      vr: 0,
      sway: 0,
      phase: 0,
      delay: 0,
    });
  }

  function spawnPuff(x, y, count, color) {
    for (let i = 0; i < count; i += 1) {
      const life = rand(0.28, 0.42);
      particles.push({
        kind: 'puff',
        x: x + rand(-6, 6) * unit,
        y: y + rand(-4, 4) * unit,
        vx: rand(-50, 50) * unit,
        vy: rand(-70, -20) * unit,
        g: -30 * unit,
        drag: 2.4,
        life,
        maxLife: life,
        size: rand(8, 14) * unit,
        color,
        rot: 0,
        vr: 0,
        sway: 0,
        phase: 0,
        delay: 0,
      });
    }
  }

  function spawnConfetti() {
    const colors = ['#ffd23f', '#ff6b4a', '#4fd6c8', '#fff4d8', '#9b7bff', '#7fe06e', '#ff8fb3'];
    const total = REDUCED_MOTION ? 30 : 130;
    for (let i = 0; i < total; i += 1) {
      const life = rand(2.4, 4.1);
      particles.push({
        kind: 'confetti',
        x: rand(0, cssW),
        y: rand(-cssH * 0.3, -unit * 10),
        vx: rand(-70, 70) * unit,
        vy: rand(60, 150) * unit,
        g: 260 * unit,
        drag: 0.85,
        life,
        maxLife: life,
        size: rand(8, 15) * unit,
        color: colors[i % colors.length],
        rot: rand(0, TAU),
        vr: rand(-7, 7),
        sway: rand(18, 54) * unit,
        phase: rand(0, TAU),
        delay: rand(0, 0.45),
      });
    }
  }

  function addPopup(x, y, text, color, size, opts = {}) {
    const life = opts.life || 0.85;
    popups.push({
      x,
      y,
      text,
      color,
      size,
      life,
      maxLife: life,
      delay: opts.delay || 0,
      rise: size * 1.35,
    });
  }

  function updateParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const p = particles[i];
      if (p.delay > 0) {
        p.delay -= dt;
        continue;
      }
      p.life -= dt;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      p.vy += p.g * dt;
      const damp = Math.exp(-p.drag * dt);
      p.vx *= damp;
      p.vy *= damp;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === 'confetti') p.x += Math.cos(p.phase + p.life * 3.4) * p.sway * dt;
      p.rot += p.vr * dt;
    }
  }

  function updatePopups(dt) {
    for (let i = popups.length - 1; i >= 0; i -= 1) {
      const p = popups[i];
      if (p.delay > 0) {
        p.delay -= dt;
        continue;
      }
      p.life -= dt;
      if (p.life <= 0) popups.splice(i, 1);
    }
  }

  function starPath(c, cx, cy, outer, inner, points, rot) {
    c.beginPath();
    for (let i = 0; i < points * 2; i += 1) {
      const radius = i % 2 === 0 ? outer : inner;
      const angle = rot + (i * Math.PI) / points;
      const x = cx + Math.cos(angle) * radius;
      const y = cy + Math.sin(angle) * radius;
      if (i === 0) c.moveTo(x, y);
      else c.lineTo(x, y);
    }
    c.closePath();
  }

  function drawParticle(p) {
    const c = fxCtx;
    const k = clamp(p.life / p.maxLife, 0, 1);

    if (p.kind === 'dot') {
      c.globalAlpha = Math.min(1, k * 1.6);
      c.fillStyle = p.color;
      c.beginPath();
      c.arc(p.x, p.y, Math.max(0.5, p.size * (0.5 + k * 0.5)), 0, TAU);
      c.fill();
    } else if (p.kind === 'star') {
      c.globalAlpha = Math.min(1, k * 1.6);
      c.save();
      c.translate(p.x, p.y);
      c.rotate(p.rot);
      starPath(c, 0, 0, p.size * 1.3, p.size * 0.56, 5, 0);
      c.fillStyle = p.color;
      c.fill();
      c.lineWidth = Math.max(1.2, p.size * 0.22);
      c.strokeStyle = 'rgba(14, 36, 51, 0.85)';
      c.lineJoin = 'round';
      c.stroke();
      c.restore();
    } else if (p.kind === 'ring') {
      const grow = 1 - k;
      c.globalAlpha = k * 0.9;
      c.strokeStyle = p.color;
      c.lineWidth = Math.max(1, p.size * 0.14 * k);
      c.beginPath();
      c.arc(p.x, p.y, p.size * (0.3 + grow * 0.9), 0, TAU);
      c.stroke();
    } else if (p.kind === 'puff') {
      c.globalAlpha = k * 0.45;
      c.fillStyle = p.color;
      c.beginPath();
      c.arc(p.x, p.y, p.size * (0.7 + (1 - k) * 0.9), 0, TAU);
      c.fill();
    } else if (p.kind === 'confetti') {
      const flip = 0.35 + 0.65 * Math.abs(Math.cos(p.phase + p.life * 6));
      c.globalAlpha = Math.min(1, k * 3.5);
      c.save();
      c.translate(p.x, p.y);
      c.rotate(p.rot);
      c.scale(1, flip);
      c.fillStyle = p.color;
      c.fillRect(-p.size / 2, -p.size * 0.28, p.size, p.size * 0.56);
      c.restore();
    }
    c.globalAlpha = 1;
  }

  function drawPopup(p) {
    const c = fxCtx;
    const t = 1 - p.life / p.maxLife;
    const alpha = t > 0.68 ? 1 - (t - 0.68) / 0.32 : 1;
    const scale = t < 0.16 ? lerp(0.5, 1.12, t / 0.16) : t < 0.3 ? lerp(1.12, 1, (t - 0.16) / 0.14) : 1;
    const y = p.y - p.rise * (1 - Math.pow(1 - t, 3));

    c.save();
    c.globalAlpha = clamp(alpha, 0, 1);
    c.translate(p.x, y);
    c.scale(scale, scale);
    c.font = `400 ${p.size}px "Bungee", "Arial Black", sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineJoin = 'round';
    c.strokeStyle = INK;
    c.lineWidth = Math.max(3, p.size * 0.2);
    c.strokeText(p.text, 0, 0);
    c.fillStyle = p.color;
    c.fillText(p.text, 0, 0);
    c.restore();
  }

  function renderFx() {
    if (!fxCtx) return;
    fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    fxCtx.clearRect(0, 0, cssW, cssH);

    if (flash > 0) {
      fxCtx.fillStyle = `rgba(255, 60, 40, ${(Math.min(1, flash) * 0.26).toFixed(3)})`;
      fxCtx.fillRect(0, 0, cssW, cssH);
    }
    for (const p of particles) {
      if (p.delay > 0) continue;
      drawParticle(p);
    }
    for (const p of popups) {
      if (p.delay > 0) continue;
      drawPopup(p);
    }
  }

  function shakeStage() {
    if (REDUCED_MOTION) return;
    retrigger(stage, 'is-shaking');
  }

  // ------------------------------------------------------------------ mallet

  function slamMallet() {
    retrigger(malletEl, 'is-slam');
  }

  // The art pivots on the grip (85%) so only the head (30%) swings.
  const MALLET_HEAD = 0.3;
  const MALLET_GRIP = 0.85;
  const MALLET_REST = (-18 * Math.PI) / 180;
  const MALLET_ARM = MALLET_HEAD - MALLET_GRIP;
  const MALLET_OFFSET_X = MALLET_GRIP + MALLET_ARM * Math.cos(MALLET_REST) - MALLET_ARM * Math.sin(MALLET_REST);
  const MALLET_OFFSET_Y = MALLET_GRIP + MALLET_ARM * Math.sin(MALLET_REST) + MALLET_ARM * Math.cos(MALLET_REST);

  function updateMallet(dt) {
    if (state === 'playing') {
      const k = 1 - Math.exp(-34 * dt);
      const prevX = malletPos.x;
      malletPos.x += (malletPos.tx - malletPos.x) * k;
      malletPos.y += (malletPos.ty - malletPos.y) * k;
      const vx = (malletPos.x - prevX) / Math.max(dt, 0.001);
      const targetLean = clamp(vx * 0.016, -10, 10);
      malletPos.lean += (targetLean - malletPos.lean) * (1 - Math.exp(-14 * dt));
    }

    const touchVisible = touchHideAt > performance.now();
    const visible = state === 'playing' && ((pointer.inside && !pointer.overButton) || malletKeyMode || touchVisible);
    malletEl.classList.toggle('is-visible', visible);
    if (state !== 'playing') malletEl.classList.remove('is-slam');

    const x = malletPos.x - malletSize * MALLET_OFFSET_X;
    const y = malletPos.y - malletSize * MALLET_OFFSET_Y;
    malletEl.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`;
    malletEl.style.setProperty('--lean', `${malletPos.lean.toFixed(1)}deg`);
  }

  function whackByKey(index) {
    if (state !== 'playing') return;
    const fx = holeFxPoint(index);
    const targetX = fx.x;
    const targetY = fx.top + fx.h * 0.3;
    malletKeyMode = true;
    pointer.overButton = false;
    malletPos.x = targetX;
    malletPos.y = targetY;
    malletPos.tx = targetX;
    malletPos.ty = targetY;
    malletPos.lean = 0;
    slamMallet();
    whackAt(index, { x: fx.x, y: fx.top + fx.h * 0.32 });
  }

  // ------------------------------------------------------------------ loop

  function update(dt) {
    shake = Math.max(0, shake - dt);
    flash = Math.max(0, flash - dt * 3);

    if (state === 'playing') {
      elapsed += dt;
      timeLeft = Math.max(0, timeLeft - dt);
      const sec = Math.ceil(timeLeft);
      if (sec !== lastTickSec) {
        lastTickSec = sec;
        if (sec > 0 && sec <= 10) Sound.tick();
      }
      syncTimerUI();

      if (streak > 0) {
        comboTimer = Math.max(0, comboTimer - dt);
        if (comboTimer <= 0) {
          streak = 0;
          syncComboUI();
        } else {
          syncComboMeter();
        }
      }

      updateSpawner(dt);
      updateSlots(dt);
      if (timeLeft <= 0) endGame();
    } else if (state === 'menu') {
      updateIdle(dt);
      updateSlots(dt);
    } else {
      updateSlots(dt);
    }

    updateParticles(dt);
    updatePopups(dt);
  }

  function frame(now) {
    const dt = Math.min(Math.max((now - lastFrame) / 1000, 0), 0.05);
    lastFrame = now;
    if (state !== 'paused') update(dt);
    updateMallet(dt);
    renderFx();
    window.requestAnimationFrame(frame);
  }

  function resize() {
    cssW = Math.max(1, stage.clientWidth);
    cssH = Math.max(1, stage.clientHeight);
    unit = cssW / 480;
    dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const bw = Math.max(1, Math.round(cssW * dpr));
    const bh = Math.max(1, Math.round(cssH * dpr));
    if (canvas.width !== bw || canvas.height !== bh) {
      canvas.width = bw;
      canvas.height = bh;
    }
    stage.style.setProperty('--u', unit.toFixed(4));
    malletSize = 128 * unit;

    if (!pointer.ready) {
      pointer.x = cssW * 0.5;
      pointer.y = cssH * 0.56;
      malletPos.x = pointer.x;
      malletPos.y = pointer.y;
      malletPos.tx = pointer.x;
      malletPos.ty = pointer.y;
      pointer.ready = true;
    }
  }

  // ------------------------------------------------------------------ ui & input

  function updateMuteUI() {
    const muted = Sound.isMuted();
    soundBtn.classList.toggle('is-muted', muted);
    soundBtn.setAttribute('aria-label', muted ? 'Nyalakan suara' : 'Matikan suara');
    soundBtn.title = `${muted ? 'Nyalakan' : 'Matikan'} suara (M)`;
  }

  function toggleMute() {
    const muted = Sound.toggle();
    writeStore(STORE_MUTED, muted ? '1' : '0');
    updateMuteUI();
    if (!muted) {
      Sound.ensure();
      Sound.click();
    }
  }

  startBtn.addEventListener('click', startGame);
  retryBtn.addEventListener('click', startGame);
  resumeBtn.addEventListener('click', resumeGame);
  restartBtn.addEventListener('click', startGame);
  homeBtn.addEventListener('click', goMenu);
  soundBtn.addEventListener('click', (event) => {
    toggleMute();
    if (event.detail > 0) blurFocus();
  });
  pauseBtn.addEventListener('click', () => {
    if (state === 'playing') pauseGame();
    else if (state === 'paused') resumeGame();
  });

  scoreValueEl.addEventListener('animationend', (event) => {
    if (event.animationName === 'scorePop') scoreValueEl.classList.remove('is-pop');
    else if (event.animationName === 'scoreHurt') scoreValueEl.classList.remove('is-hurt');
  });

  comboValueEl.addEventListener('animationend', (event) => {
    if (event.animationName === 'comboPop') comboCard.classList.remove('is-pop');
  });

  comboCard.addEventListener('animationend', (event) => {
    if (event.animationName === 'comboHot') comboCard.classList.remove('is-hot');
  });

  stage.addEventListener('animationend', (event) => {
    if (event.target === stage && event.animationName === 'stageShake') {
      stage.classList.remove('is-shaking');
    }
  });

  malletEl.querySelector('.mallet__art').addEventListener('animationend', (event) => {
    if (event.animationName === 'malletSlam') malletEl.classList.remove('is-slam');
  });

  stage.addEventListener('pointermove', (event) => {
    if (event.pointerType && event.pointerType !== 'mouse') return;
    const p = pointFromEvent(event);
    pointer.inside = true;
    pointer.x = p.x;
    pointer.y = p.y;
    const target = event.target;
    pointer.overButton = !!(target && typeof target.closest === 'function' && target.closest('button'));
    malletKeyMode = false;
    malletPos.tx = p.x;
    malletPos.ty = p.y;
  });

  stage.addEventListener('pointerleave', (event) => {
    if (event.pointerType && event.pointerType !== 'mouse') return;
    pointer.inside = false;
    pointer.overButton = false;
    malletKeyMode = false;
  });

  stage.addEventListener('pointerdown', (event) => {
    const isMouse = !event.pointerType || event.pointerType === 'mouse';
    if (isMouse && event.button !== 0) return;
    const target = event.target;
    if (target && typeof target.closest === 'function' && target.closest('button')) return;
    if (state !== 'playing') return;

    event.preventDefault();
    const p = pointFromEvent(event);
    malletKeyMode = false;
    if (isMouse) {
      pointer.inside = true;
      pointer.overButton = false;
      pointer.x = p.x;
      pointer.y = p.y;
    } else {
      touchHideAt = performance.now() + 240;
      Sound.ensure();
    }
    malletPos.x = p.x;
    malletPos.y = p.y;
    malletPos.tx = p.x;
    malletPos.ty = p.y;
    malletPos.lean = 0;
    slamMallet();

    const cell = target && typeof target.closest === 'function' ? target.closest('.cell') : null;
    if (cell) {
      whackAt(Number(cell.dataset.index), { x: p.x, y: p.y });
    } else {
      Sound.miss();
      spawnPuff(p.x, p.y, 2, '#fff4d8');
    }
  });

  stage.addEventListener('contextmenu', (event) => event.preventDefault());

  window.addEventListener('keydown', (event) => {
    const code = event.code;
    const tag = event.target && event.target.tagName ? event.target.tagName : '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    if (code === 'Space' || code === 'Enter' || code === 'NumpadEnter') {
      if (state === 'playing') {
        if (code === 'Space') event.preventDefault();
        return;
      }
      const active = document.activeElement;
      if (active && active.tagName === 'BUTTON') return; // Native activation for focused buttons.
      if (state === 'menu' || state === 'gameover') {
        event.preventDefault();
        if (!event.repeat) startGame();
      }
      return;
    }

    if (code === 'KeyP' || code === 'Escape') {
      if (state === 'playing') {
        event.preventDefault();
        pauseGame();
      } else if (state === 'paused') {
        event.preventDefault();
        resumeGame();
      }
      return;
    }

    if (code === 'KeyM') {
      if (!event.repeat) toggleMute();
      return;
    }

    if (code === 'KeyR') {
      if (state === 'paused' || state === 'gameover') {
        event.preventDefault();
        if (!event.repeat) startGame();
      }
      return;
    }

    const index = KEY_INDEX[code];
    if (index !== undefined && state === 'playing') {
      event.preventDefault();
      if (!event.repeat) whackByKey(index);
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && state === 'playing') pauseGame();
  });

  window.addEventListener('blur', () => {
    if (state === 'playing') pauseGame();
  });

  const rotateQuery = window.matchMedia('(orientation: landscape) and (max-height: 520px)');
  const onRotateChange = () => {
    if (rotateQuery.matches && state === 'playing') pauseGame();
  };
  if (typeof rotateQuery.addEventListener === 'function') rotateQuery.addEventListener('change', onRotateChange);
  else if (typeof rotateQuery.addListener === 'function') rotateQuery.addListener(onRotateChange);

  // ------------------------------------------------------------------ boot

  buildField();
  resize();
  refreshBestUI();
  updateMuteUI();
  syncScoreUI();
  syncTimerUI();
  syncComboUI();

  window.addEventListener('resize', resize);
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(resize).observe(stage);

  window.requestAnimationFrame(frame);

  window.__gebugizar = Object.freeze({
    get state() {
      return state;
    },
    get score() {
      return score;
    },
    get timeLeft() {
      return timeLeft;
    },
    get elapsed() {
      return elapsed;
    },
    get combo() {
      return multiplier();
    },
    get streak() {
      return streak;
    },
    get maxCombo() {
      return maxMult;
    },
    get hits() {
      return hits;
    },
    get bombsHit() {
      return bombsHit;
    },
    get best() {
      return best;
    },
    get holes() {
      return slots.map((slot) => ({
        state: slot.state,
        type: slot.state === 'up' ? slot.type : null,
        progress: slot.state === 'up' && slot.duration > 0 ? clamp(slot.t / slot.duration, 0, 1) : 0,
      }));
    },
    start: startGame,
    pause: pauseGame,
    resume: resumeGame,
    menu: goMenu,
    whack(index) {
      return whackAt(index);
    },
  });
})();
