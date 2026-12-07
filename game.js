(() => {
  "use strict";

  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  const $ = (id) => document.getElementById(id);
  const ui = {
    shell: $("game-shell"),
    score: $("score"),
    energy: $("energy"),
    dash: $("dash-meter"),
    lives: $("lives"),
    timer: $("timer"),
    level: $("level"),
    best: $("best-score"),
    layer: $("screen-layer"),
    card: $("screen-card"),
    pause: $("pause-button"),
    restart: $("restart-button"),
    menu: $("menu-button"),
    sound: $("header-sound"),
    music: $("header-music"),
    fullscreen: $("fullscreen-button"),
    toast: $("toast")
  };

  const VIEW_W = canvas.width;
  const VIEW_H = canvas.height;
  const FLOOR_Y = 470;
  const GRAVITY = 0.62;
  const MAX_FALL = 14;
  const MOVE_SPEED = 4.55;
  const JUMP_VY = -13.2;
  const DASH_SPEED = 10.6;
  const DASH_TICKS = 10;
  const DASH_COOLDOWN = 1.15;
  const COYOTE_TIME = 0.11;
  const JUMP_BUFFER_TIME = 0.12;
  const REDUCED_MOTION = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const LEVELS = [
    {
      name: "NEON LAB",
      subtitle: "The abandoned training facility",
      theme: "lab",
      worldW: 1960,
      target: 6,
      lives: 3,
      parTime: 45,
      accent: "#66eadb",
      sky: ["#102d48", "#081224"],
      // [x, y, w, h, moveX?, moveY?, speed?]
      platforms: [
        [210, 385, 155, 18],
        [440, 325, 150, 18],
        [690, 375, 155, 18],
        [980, 345, 150, 18],
        [1215, 285, 150, 18],
        [1460, 355, 155, 18],
        [1670, 295, 140, 18]
      ],
      checkpoints: [[910, FLOOR_Y]],
      jumpPads: [],
      orbs: [
        [145, 425], [285, 342], [515, 282], [765, 332],
        [1055, 302], [1290, 242], [1535, 312], [1740, 252]
      ],
      crystals: [[615, 265], [1145, 235], [1780, 425]],
      // [x, y, minX, maxX, speed, kind]
      hazards: [
        [370, 442, 320, 440, 1.05, "ground"],
        [850, 442, 780, 895, 1.15, "ground"],
        [1390, 442, 1320, 1465, 1.25, "ground"]
      ],
      tutorial: "Collect 6 isotope cells and reach the exit portal. Use Shift to Pantograph Dash!"
    },
    {
      name: "CRYO VAULT",
      subtitle: "A frozen archive of unstable energy",
      theme: "cryo",
      worldW: 2140,
      target: 7,
      lives: 3,
      parTime: 55,
      accent: "#82caff",
      sky: ["#1a335e", "#09132b"],
      platforms: [
        [170, 385, 135, 18],
        [380, 320, 135, 18],
        [575, 275, 120, 18, 120, 0, 1.2],
        [870, 345, 140, 18],
        [1140, 370, 130, 18],
        [1330, 225, 145, 18],
        [1555, 310, 125, 18, 0, -70, 1.35],
        [1760, 290, 145, 18]
      ],
      checkpoints: [[1070, FLOOR_Y]],
      jumpPads: [[1185, 370]],
      orbs: [
        [115, 425], [235, 342], [445, 277], [695, 232],
        [940, 302], [1205, 325], [1400, 182], [1615, 215], [1830, 247]
      ],
      crystals: [[525, 235], [1270, 175], [1955, 425]],
      hazards: [
        [320, 442, 260, 390, 1.35, "ground"],
        [760, 442, 690, 840, 1.45, "ground"],
        [1260, 442, 1180, 1340, 1.5, "ground"],
        [1690, 442, 1610, 1765, 1.55, "ground"],
        [980, 235, 920, 1080, 1.2, "aerial"]
      ],
      tutorial: "Cryo Vault: ride moving platforms, trigger flux jump pads, and watch for aerial drones."
    },
    {
      name: "SOLAR REACTOR",
      subtitle: "The overheated power distribution deck",
      theme: "solar",
      worldW: 2300,
      target: 8,
      lives: 3,
      parTime: 65,
      accent: "#ffb36f",
      sky: ["#4a2a42", "#19102a"],
      platforms: [
        [180, 375, 125, 18],
        [380, 300, 125, 18],
        [570, 355, 115, 18, 110, 0, 1.45],
        [825, 285, 125, 18],
        [1070, 360, 125, 18],
        [1275, 345, 115, 18, 0, -90, 1.5],
        [1465, 250, 130, 18],
        [1675, 345, 125, 18],
        [1880, 225, 135, 18],
        [2055, 315, 115, 18]
      ],
      checkpoints: [[1015, FLOOR_Y]],
      jumpPads: [[960, FLOOR_Y], [1715, 345]],
      orbs: [
        [115, 425], [242, 332], [442, 257], [675, 312], [888, 242],
        [1132, 317], [1332, 215], [1530, 207], [1945, 182], [2112, 272]
      ],
      crystals: [[535, 235], [960, 215], [1810, 175], [2160, 425]],
      hazards: [
        [320, 442, 260, 395, 1.65, "ground"],
        [650, 442, 570, 730, 1.75, "ground"],
        [1190, 442, 1110, 1265, 1.8, "ground"],
        [1560, 442, 1480, 1650, 1.85, "ground"],
        [1950, 442, 1870, 2045, 1.95, "ground"],
        [760, 215, 700, 845, 1.35, "aerial"],
        [1610, 200, 1550, 1700, 1.45, "aerial"]
      ],
      tutorial: "Solar Reactor: chain flux boosters with your dash to stay above the patrol grid."
    },
    {
      name: "QUANTUM CORE",
      subtitle: "The unstable heart of the Pantograph",
      theme: "quantum",
      worldW: 2480,
      target: 9,
      lives: 3,
      parTime: 75,
      accent: "#ff83c1",
      sky: ["#43234f", "#140b27"],
      platforms: [
        [155, 380, 120, 18],
        [350, 305, 115, 18],
        [525, 250, 110, 18, 115, 0, 1.65],
        [795, 325, 120, 18],
        [990, 250, 115, 18],
        [1225, 360, 115, 18, 0, -95, 1.65],
        [1420, 260, 120, 18],
        [1610, 325, 110, 18, 115, 0, 1.75],
        [1885, 260, 120, 18],
        [2075, 365, 115, 18],
        [2240, 230, 115, 18]
      ],
      checkpoints: [[1165, FLOOR_Y], [2040, FLOOR_Y]],
      jumpPads: [[735, FLOOR_Y], [2115, 365]],
      orbs: [
        [95, 425], [215, 337], [407, 262], [635, 207], [855, 282], [1047, 207],
        [1282, 222], [1480, 217], [1720, 282], [1945, 217], [2297, 187]
      ],
      crystals: [[480, 215], [935, 200], [1560, 195], [2005, 195], [2350, 425]],
      hazards: [
        [285, 442, 220, 355, 1.9, "ground"],
        [620, 442, 540, 690, 2.0, "ground"],
        [920, 442, 840, 995, 2.05, "ground"],
        [1360, 442, 1280, 1445, 2.1, "ground"],
        [1780, 442, 1690, 1860, 2.15, "ground"],
        [2200, 442, 2120, 2295, 2.25, "ground"],
        [580, 185, 515, 665, 1.5, "aerial"],
        [1345, 190, 1275, 1425, 1.55, "aerial"],
        [1830, 195, 1755, 1915, 1.65, "aerial"]
      ],
      tutorial: "Final protocol: recover 9 isotope cells through the Quantum Core and stabilize the facility."
    }
  ];

  const input = new Set();
  const touch = new Set();
  let state = "menu";
  let levelIndex = 0;
  let score = 0;
  let lives = 3;
  let energy = 0;
  let elapsed = 0;
  let hitsTaken = 0;
  let crystalsTaken = 0;
  let portalAnnounced = false;
  let confirmReset = false;

  let best = readNumber("ip-best", 0);
  let unlocked = Math.max(1, Math.min(LEVELS.length, readNumber("ip-unlocked", 1)));
  let zoneStars = readJson("ip-stars", [0, 0, 0, 0]);
  let soundOn = readBoolean("ip-sound", true);
  let musicOn = readBoolean("ip-music", false);
  let shakeOn = readBoolean("ip-shake", !REDUCED_MOTION);

  let player = null;
  let platforms = [];
  let checkpoints = [];
  let jumpPads = [];
  let orbs = [];
  let crystals = [];
  let hazards = [];
  let particles = [];
  let popups = [];
  let trail = [];
  let ambientMotes = [];
  let exit = null;
  let cameraX = 0;
  let shakeTime = 0;
  let shakeIntensity = 0;
  let lastTime = 0;
  let audio = null;
  let musicTimer = 0;
  let musicStep = 0;
  let toastTimer = 0;
  let animFrame = 0;

  function readNumber(key, fallback) {
    try {
      const n = Number(localStorage.getItem(key));
      return Number.isFinite(n) && n > 0 ? n : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function readBoolean(key, fallback) {
    try {
      const value = localStorage.getItem(key);
      return value === null ? fallback : value === "true";
    } catch (_) {
      return fallback;
    }
  }

  function readJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback.slice();
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) && parsed.length === fallback.length ? parsed.map((v) => Math.max(0, Math.min(3, Number(v) || 0))) : fallback.slice();
    } catch (_) {
      return fallback.slice();
    }
  }

  function persist(key, value) {
    try {
      localStorage.setItem(key, typeof value === "string" ? value : JSON.stringify(value));
    } catch (_) {}
  }

  function setBest() {
    if (score > best) {
      best = score;
      persist("ip-best", String(best));
    }
    ui.best.textContent = String(best).padStart(5, "0");
  }

  function ensureAudio() {
    if (!soundOn && !musicOn) return null;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      audio = audio || new AudioCtx();
      if (audio.state === "suspended") audio.resume();
      return audio;
    } catch (_) {
      return null;
    }
  }

  function tone(freq, duration = 0.09, type = "sine", volume = 0.028, endFreq = null) {
    if (!soundOn) return;
    const ctxAudio = ensureAudio();
    if (!ctxAudio) return;
    try {
      const now = ctxAudio.currentTime;
      const osc = ctxAudio.createOscillator();
      const gain = ctxAudio.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
      }
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);
      osc.connect(gain);
      gain.connect(ctxAudio.destination);
      osc.start(now);
      osc.stop(now + duration);
    } catch (_) {}
  }

  function playMusicTick() {
    if (!musicOn || state !== "playing") return;
    const ctxAudio = ensureAudio();
    if (!ctxAudio) return;
    const scales = [
      [130.81, 164.81, 196.0, 246.94],
      [146.83, 174.61, 220.0, 261.63],
      [164.81, 196.0, 246.94, 293.66],
      [174.61, 207.65, 261.63, 311.13]
    ];
    const chord = scales[levelIndex] || scales[0];
    const freq = chord[musicStep % chord.length];
    musicStep++;
    try {
      const now = ctxAudio.currentTime;
      const osc = ctxAudio.createOscillator();
      const gain = ctxAudio.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0005, now);
      gain.gain.linearRampToValueAtTime(0.012, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0004, now + 0.45);
      osc.connect(gain);
      gain.connect(ctxAudio.destination);
      osc.start(now);
      osc.stop(now + 0.46);
    } catch (_) {}
  }

  function beepSequence(notes = [520, 690, 880]) {
    notes.forEach((f, idx) => {
      window.setTimeout(() => tone(f, 0.14 + idx * 0.03, "triangle", 0.03), idx * 100);
    });
  }

  function formatTime(seconds) {
    const total = Math.max(0, Math.floor(seconds));
    const mins = String(Math.floor(total / 60)).padStart(2, "0");
    const secs = String(total % 60).padStart(2, "0");
    return mins + ":" + secs;
  }

  function updateAudioButtons() {
    ui.sound.textContent = soundOn ? "♫" : "♪";
    ui.sound.classList.toggle("muted", !soundOn);
    ui.sound.setAttribute("aria-pressed", String(soundOn));
    ui.music.textContent = musicOn ? "∿" : "∅";
    ui.music.classList.toggle("muted", !musicOn);
    ui.music.setAttribute("aria-pressed", String(musicOn));
  }

  function updateHud() {
    const config = LEVELS[levelIndex];
    ui.score.textContent = String(score).padStart(5, "0");
    ui.energy.textContent = energy + " / " + config.target;
    ui.energy.style.color = energy >= config.target ? config.accent : "";
    ui.lives.textContent = "♥ ".repeat(Math.max(0, lives)).trim() || "—";
    ui.lives.setAttribute("aria-label", lives + " lives");
    ui.timer.textContent = formatTime(elapsed);
    ui.level.textContent = String(levelIndex + 1).padStart(2, "0") + " / 0" + LEVELS.length;
    ui.best.textContent = String(best).padStart(5, "0");
    if (player && ui.dash) {
      const ratio = player.dashCooldown <= 0 ? 1 : Math.max(0, 1 - player.dashCooldown / DASH_COOLDOWN);
      ui.dash.style.width = Math.round(ratio * 100) + "%";
      ui.dash.classList.toggle("ready", ratio >= 0.99);
    }
  }

  function setState(next) {
    state = next;
    ui.pause.disabled = next !== "playing" && next !== "paused";
    ui.pause.textContent = next === "paused" ? "Resume" : "Pause";
  }

  function showScreen(markup, wide = false) {
    ui.card.classList.toggle("wide", wide);
    ui.card.innerHTML = markup;
    ui.layer.classList.remove("hidden");
    ui.layer.scrollTop = 0;
  }

  function hideScreen() {
    ui.layer.classList.add("hidden");
  }

  function button(label, action, variant = "secondary") {
    const cls = variant === true || variant === "primary"
      ? "primary-button"
      : variant === "danger"
        ? "danger-button"
        : "secondary-button";
    return '<button type="button" class="' + cls + '" data-action="' + action + '">' + label + "</button>";
  }

  function starsMarkup(count) {
    return "★".repeat(count) + "☆".repeat(3 - count);
  }

  function mainMenu() {
    confirmReset = false;
    setState("menu");
    const totalStars = zoneStars.reduce((acc, s) => acc + s, 0);
    showScreen(
      '<p class="eyebrow">WELCOME, EXPLORER</p><h2>Isotope Pantograph</h2>' +
      '<p class="screen-copy">The facility is offline. Traverse four research zones, unleash your Pantograph energy dash, and restore the quantum core.</p>' +
      '<div class="button-row">' + button("Start mission →", "start", "primary") + button("Choose zone", "select") + "</div>" +
      '<div class="button-row">' + button("How to play", "instructions") + button("Settings", "settings") + "</div>" +
      '<p class="screen-copy">Zones unlocked: ' + unlocked + " / 4 &nbsp;·&nbsp; Mastery: " + totalStars + " / 12 ★ &nbsp;·&nbsp; Best: " + best + "</p>"
    );
  }

  function levelSelect() {
    setState("select");
    const tags = ["BEGINNER", "INTERMEDIATE", "ADVANCED", "EXPERT"];
    const cards = LEVELS.map((level, i) => {
      const locked = i + 1 > unlocked;
      const stars = zoneStars[i] || 0;
      const starText = locked ? "LOCKED" : starsMarkup(stars);
      return '<button type="button" class="level-button ' + (i === levelIndex ? "current" : "") + '" data-action="level" data-level="' + i + '"' + (locked ? " disabled" : "") + ">" +
        '<div class="level-head"><small>ZONE 0' + (i + 1) + " · " + tags[i] + '</small><span class="level-stars ' + (stars === 0 ? "empty" : "") + '">' + starText + "</span></div>" +
        "<strong>" + level.name + "</strong>" +
        "<small>" + (locked ? "COMPLETE PREVIOUS ZONE TO UNLOCK" : level.subtitle) + "</small></button>";
    }).join("");
    showScreen(
      '<p class="eyebrow">MISSION SELECT</p><h2>Choose a research zone</h2>' +
      '<p class="screen-copy">Complete zones to unlock the full facility. Collect all crystals without taking damage to earn 3 stars.</p>' +
      '<div class="menu-grid">' + cards + "</div>" +
      '<div class="button-row">' + button("Back to menu", "menu") + "</div>",
      true
    );
  }

  function instructions() {
    setState("instructions");
    showScreen(
      '<p class="eyebrow">FIELD MANUAL</p><h2>How to play</h2><div class="screen-list">' +
      "<div><b>MOVE &amp; JUMP</b> — Arrow keys or A / D to run. Space, W, or Up to jump (hold longer for higher jumps).</div>" +
      "<div><b>PANTOGRAPH DASH</b> — Press Shift, J, or K (or touch DASH) for an energy burst. Isotope cells &amp; flux pads recharge dash instantly.</div>" +
      "<div><b>RECOVER &amp; RELAY</b> — Gather glowing isotope cells to unlock the portal. Touch Relay Pylons mid-zone to save checkpoints.</div>" +
      "<div><b>BONUS CRYSTALS</b> — Golden crystals award +250 points and are required alongside a zero-hit run for a 3-star rating.</div>" +
      "<div><b>HAZARDS</b> — Avoid ground patrol drones and aerial sentinels. Losing all 3 lives restarts the zone.</div>" +
      "<div><b>SHORTCUTS</b> — Press Esc or P to pause, R to restart zone, M to mute SFX, and F for fullscreen.</div>" +
      '</div><div class="button-row">' + button("Back to menu", "menu", "primary") + "</div>"
    );
  }

  function settings() {
    setState("settings");
    const resetLabel = confirmReset ? "Click again to confirm reset" : "Reset saved progress";
    showScreen(
      '<p class="eyebrow">SYSTEM CONFIGURATION</p><h2>Settings</h2>' +
      '<div class="setting-row"><span>Sound effects</span><button type="button" class="toggle-button ' + (soundOn ? "" : "off") + '" data-action="sound">' + (soundOn ? "ON" : "OFF") + "</button></div>" +
      '<div class="setting-row"><span>Ambient synth pulse</span><button type="button" class="toggle-button ' + (musicOn ? "" : "off") + '" data-action="music">' + (musicOn ? "ON" : "OFF") + "</button></div>" +
      '<div class="setting-row"><span>Screen shake effects</span><button type="button" class="toggle-button ' + (shakeOn ? "" : "off") + '" data-action="shake">' + (shakeOn ? "ON" : "OFF") + "</button></div>" +
      '<div class="setting-row"><span>Saved progress</span><strong>' + unlocked + " / 4 zones · " + zoneStars.reduce((a, b) => a + b, 0) + " / 12 ★</strong></div>" +
      '<div class="setting-row"><span>Best score</span><strong>' + best + "</strong></div>" +
      '<div class="button-row">' + button(resetLabel, "resetProgress", "danger") + button("Back to menu", "menu", "primary") + "</div>"
    );
  }

  function pauseScreen() {
    setState("paused");
    showScreen(
      '<p class="eyebrow">MISSION PAUSED</p><h2>Take a breather</h2>' +
      '<p class="screen-copy">Zone ' + String(levelIndex + 1).padStart(2, "0") + " — " + LEVELS[levelIndex].name + ". Your checkpoint, score, and cells are safe.</p>" +
      '<div class="button-row">' + button("Resume mission", "resume", "primary") + button("Restart zone", "restart") + "</div>" +
      '<div class="button-row">' + button("Settings", "settings") + button("Main menu", "menu") + "</div>"
    );
  }

  function gameOverScreen() {
    setState("gameover");
    setBest();
    showScreen(
      '<p class="eyebrow">SIGNAL LOST</p><h2>Zone failed</h2>' +
      '<p class="screen-copy">You recovered ' + energy + " of " + LEVELS[levelIndex].target + " isotope cells in " + formatTime(elapsed) + ". Final score: " + score + ".</p>" +
      '<div class="button-row">' + button("Try this zone again", "retry", "primary") + button("Choose zone", "select") + "</div>" +
      '<div class="button-row">' + button("Main menu", "menu") + "</div>"
    );
  }

  function completedScreen(summary) {
    setState("complete");
    setBest();
    const final = levelIndex === LEVELS.length - 1;
    const s = summary || { clearBonus: 500, noHitBonus: 0, speedBonus: 0, stars: 1 };
    showScreen(
      '<p class="eyebrow">' + (final ? "FACILITY RESTORED" : "ZONE COMPLETE") + "</p>" +
      "<h2>" + (final ? "You saved the Pantograph!" : LEVELS[levelIndex].name + " secured") + "</h2>" +
      '<div class="star-banner" aria-label="' + s.stars + ' out of 3 stars">' + starsMarkup(s.stars) + "</div>" +
      '<div class="summary-grid">' +
      '<div class="summary-cell"><span>TIME</span><strong>' + formatTime(elapsed) + "</strong></div>" +
      '<div class="summary-cell"><span>CRYSTALS</span><strong>' + crystalsTaken + " / " + crystals.length + "</strong></div>" +
      '<div class="summary-cell"><span>ZONE BONUS</span><strong>+' + (s.clearBonus + s.noHitBonus + s.speedBonus) + "</strong></div>" +
      "</div>" +
      '<p class="screen-copy">' + (final ? "All four research zones are complete. The quantum core is stable!" : "Score carries into the next zone. Keep your momentum!") + "<br>Total Score: " + score + " · Best: " + best + "</p>" +
      '<div class="button-row">' + (final ? button("Play again", "start", "primary") : button("Continue to next zone →", "next", "primary")) + button("Zone select", "select") + "</div>" +
      '<div class="button-row">' + button("Main menu", "menu") + "</div>"
    );
  }

  function loadLevel(index, freshLives = false) {
    levelIndex = index;
    const config = LEVELS[index];
    if (freshLives) lives = config.lives;
    energy = 0;
    elapsed = 0;
    hitsTaken = 0;
    crystalsTaken = 0;
    portalAnnounced = false;
    cameraX = 0;
    shakeTime = 0;
    shakeIntensity = 0;
    particles = [];
    popups = [];
    trail = [];

    platforms = config.platforms.map(([x, y, w, h, moveX = 0, moveY = 0, speed = 1], i) => ({
      x, y, w, h,
      baseX: x, baseY: y,
      prevX: x, prevY: y,
      moveX, moveY, speed,
      phase: i * 0.9
    }));

    checkpoints = config.checkpoints.map(([x, y]) => ({
      x, y, w: 28, h: 64, active: false
    }));

    jumpPads = config.jumpPads.map(([x, y]) => ({
      x, y, w: 40, h: 12, pulse: 0
    }));

    orbs = config.orbs.map(([x, y], i) => ({
      x, y, r: 9, phase: i * 0.8, taken: false
    }));

    crystals = config.crystals.map(([x, y], i) => ({
      x, y, r: 11, phase: i * 1.3, taken: false
    }));

    hazards = config.hazards.map(([x, y, min, max, speed, kind = "ground"], i) => ({
      x, y, baseY: y,
      w: kind === "aerial" ? 36 : 34,
      h: kind === "aerial" ? 22 : 25,
      min, max, speed, kind,
      dir: 1,
      phase: i * 1.7
    }));

    ambientMotes = Array.from({ length: 42 }, (_, i) => ({
      x: (i * 197) % config.worldW,
      y: 45 + ((i * 89) % (FLOOR_Y - 75)),
      r: 1 + (i % 3) * 0.65,
      vx: (config.theme === "cryo" ? -0.25 : 0.12) + ((i % 5) - 2) * 0.08,
      vy: config.theme === "cryo" ? 0.45 + (i % 3) * 0.2 : config.theme === "solar" ? -0.5 - (i % 3) * 0.2 : Math.sin(i) * 0.15
    }));

    exit = { x: config.worldW - 95, y: FLOOR_Y - 82, w: 50, h: 82 };
    player = {
      x: 55,
      y: FLOOR_Y - 46,
      w: 30,
      h: 46,
      vx: 0,
      vy: 0,
      facing: 1,
      onGround: true,
      coyote: COYOTE_TIME,
      jumpBuffer: 0,
      dashTicks: 0,
      dashCooldown: 0,
      dashDir: 1,
      invulnerable: 0,
      walk: 0,
      scaleX: 1,
      scaleY: 1,
      standingOn: null,
      checkpointX: 55,
      checkpointY: FLOOR_Y - 46
    };

    updateHud();
    draw();
  }

  function startMission() {
    score = 0;
    loadLevel(0, true);
    setState("playing");
    hideScreen();
    toast(LEVELS[0].tutorial);
    lastTime = performance.now();
    requestLoop();
  }

  function beginSelected(index, carryScore = false) {
    if (index + 1 > unlocked) return;
    if (!carryScore) score = 0;
    loadLevel(index, true);
    setState("playing");
    hideScreen();
    toast(LEVELS[index].tutorial);
    lastTime = performance.now();
    requestLoop();
  }

  function restartLevel() {
    loadLevel(levelIndex, true);
    setState("playing");
    hideScreen();
    lastTime = performance.now();
    requestLoop();
    toast("Zone restarted.");
  }

  function resume() {
    setState("playing");
    hideScreen();
    lastTime = performance.now();
    requestLoop();
  }

  function requestLoop() {
    if (animFrame) cancelAnimationFrame(animFrame);
    animFrame = requestAnimationFrame(loop);
  }

  function toast(message) {
    ui.toast.textContent = message;
    ui.toast.classList.add("visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => ui.toast.classList.remove("visible"), 2600);
  }

  function addPopup(x, y, text, color = "#eaffff") {
    popups.push({ x, y, text, color, life: 42, maxLife: 42 });
  }

  function triggerShake(intensity = 5, duration = 0.22) {
    if (!shakeOn || REDUCED_MOTION) return;
    shakeIntensity = Math.max(shakeIntensity, intensity);
    shakeTime = Math.max(shakeTime, duration);
  }

  function burst(x, y, color, count = 14, speedScale = 1) {
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.3;
      const speed = (1.1 + Math.random() * 2.5) * speedScale;
      particles.push({
        x, y,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed - 0.35,
        size: 2.5 + Math.random() * 2.5,
        life: 26,
        maxLife: 26,
        color
      });
    }
  }

  function triggerJump() {
    if (state !== "playing" || !player) return;
    player.jumpBuffer = JUMP_BUFFER_TIME;
  }

  function executeJump() {
    player.vy = JUMP_VY;
    player.onGround = false;
    player.coyote = 0;
    player.jumpBuffer = 0;
    player.standingOn = null;
    player.scaleX = 0.82;
    player.scaleY = 1.18;
    burst(player.x + player.w / 2, player.y + player.h, "#d7e8ff", 6, 0.55);
    tone(300, 0.09, "triangle", 0.022, 480);
  }

  function releaseJump() {
    if (state !== "playing" || !player) return;
    if (player.vy < -5.5 && player.dashTicks <= 0) {
      player.vy *= 0.58;
    }
  }

  function triggerDash() {
    if (state !== "playing" || !player) return;
    if (player.dashCooldown > 0 || player.dashTicks > 0) return;
    const right = input.has("right") || touch.has("right");
    const left = input.has("left") || touch.has("left");
    const dir = (right ? 1 : 0) - (left ? 1 : 0);
    player.dashDir = dir !== 0 ? dir : player.facing;
    player.facing = player.dashDir;
    player.dashTicks = DASH_TICKS;
    player.dashCooldown = DASH_COOLDOWN;
    player.vy = 0;
    player.scaleX = 1.24;
    player.scaleY = 0.82;
    triggerShake(2.2, 0.1);
    burst(player.x + player.w / 2, player.y + player.h / 2, LEVELS[levelIndex].accent, 10, 0.9);
    tone(480, 0.11, "sawtooth", 0.018, 860);
  }

  function updatePlatforms(dt) {
    for (const p of platforms) {
      p.prevX = p.x;
      p.prevY = p.y;
      if (p.moveX !== 0 || p.moveY !== 0) {
        p.phase += 0.024 * p.speed * dt;
        const t = 0.5 - 0.5 * Math.cos(p.phase);
        p.x = p.baseX + p.moveX * t;
        p.y = p.baseY + p.moveY * t;
      }
    }
  }

  function moveAxis(dt) {
    const config = LEVELS[levelIndex];
    const right = input.has("right") || touch.has("right");
    const left = input.has("left") || touch.has("left");
    const direction = (right ? 1 : 0) - (left ? 1 : 0);

    if (player.standingOn) {
      player.x += player.standingOn.x - player.standingOn.prevX;
      player.y += player.standingOn.y - player.standingOn.prevY;
    }

    if (player.dashTicks > 0) {
      player.vx = player.dashDir * DASH_SPEED;
      player.vy = 0;
      player.dashTicks -= dt;
      trail.push({
        x: player.x, y: player.y, w: player.w, h: player.h,
        life: 12, maxLife: 12, color: config.accent
      });
    } else {
      if (direction !== 0) {
        player.facing = direction;
        const accel = player.onGround ? 0.85 : 0.58;
        const targetVx = direction * MOVE_SPEED;
        player.vx += (targetVx - player.vx) * Math.min(1, accel * dt);
      } else {
        const friction = player.onGround ? 0.72 : 0.91;
        player.vx *= Math.pow(friction, dt);
        if (Math.abs(player.vx) < 0.08) player.vx = 0;
      }
      player.vy = Math.min(MAX_FALL, player.vy + GRAVITY * dt);
    }

    player.x = Math.max(0, Math.min(config.worldW - player.w, player.x + player.vx * dt));
    if (direction !== 0 && player.onGround) {
      player.walk += Math.abs(player.vx) * 0.11 * dt;
    }

    const oldY = player.y;
    const wasOnGround = player.onGround;
    player.y += player.vy * dt;
    player.onGround = false;
    player.standingOn = null;

    if (player.y + player.h >= FLOOR_Y) {
      player.y = FLOOR_Y - player.h;
      if (!wasOnGround && player.vy > 5.5) {
        player.scaleX = 1.18;
        player.scaleY = 0.84;
        burst(player.x + player.w / 2, FLOOR_Y, "#a9c5eb", 5, 0.45);
        tone(140, 0.05, "sine", 0.015, 90);
      }
      player.vy = 0;
      player.onGround = true;
    }

    if (player.vy >= 0) {
      for (const p of platforms) {
        const overlapsX = player.x + player.w > p.x + 2 && player.x < p.x + p.w - 2;
        const prevBottom = oldY + player.h;
        const curBottom = player.y + player.h;
        const crossedTop = prevBottom <= p.prevY + 8 && curBottom >= p.y;
        if (overlapsX && crossedTop) {
          if (!wasOnGround && player.vy > 5.5) {
            player.scaleX = 1.16;
            player.scaleY = 0.86;
            burst(player.x + player.w / 2, p.y, config.accent, 5, 0.4);
          }
          player.y = p.y - player.h;
          player.vy = 0;
          player.onGround = true;
          player.standingOn = p;
          break;
        }
      }
    }

    if (player.onGround) {
      player.coyote = COYOTE_TIME;
    } else if (player.coyote > 0) {
      player.coyote = Math.max(0, player.coyote - dt / 60);
    }

    if (player.jumpBuffer > 0) {
      player.jumpBuffer = Math.max(0, player.jumpBuffer - dt / 60);
      if (player.coyote > 0) {
        executeJump();
      }
    }

    if (player.dashCooldown > 0) {
      player.dashCooldown = Math.max(0, player.dashCooldown - dt / 60);
    }
    if (player.invulnerable > 0) {
      player.invulnerable = Math.max(0, player.invulnerable - dt / 60);
    }

    player.scaleX += (1 - player.scaleX) * Math.min(1, 0.22 * dt);
    player.scaleY += (1 - player.scaleY) * Math.min(1, 0.22 * dt);
  }

  function overlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function checkJumpPads(dt) {
    for (const pad of jumpPads) {
      if (pad.pulse > 0) pad.pulse = Math.max(0, pad.pulse - dt / 60);
      const box = { x: pad.x, y: pad.y - pad.h, w: pad.w, h: pad.h + 4 };
      if (player.vy >= -1 && overlap(player, box)) {
        player.vy = -17.5;
        player.onGround = false;
        player.standingOn = null;
        player.coyote = 0;
        player.dashCooldown = 0;
        player.scaleX = 0.78;
        player.scaleY = 1.26;
        pad.pulse = 0.45;
        burst(pad.x + pad.w / 2, pad.y - 6, "#66eadb", 12, 1.15);
        addPopup(pad.x + pad.w / 2, pad.y - 26, "FLUX BOOST", "#66eadb");
        tone(280, 0.18, "triangle", 0.03, 740);
      }
    }
  }

  function checkCheckpoints() {
    for (const cp of checkpoints) {
      if (!cp.active && overlap(player, { x: cp.x - 10, y: cp.y - cp.h, w: cp.w + 20, h: cp.h })) {
        cp.active = true;
        player.checkpointX = cp.x;
        player.checkpointY = cp.y - player.h;
        burst(cp.x + cp.w / 2, cp.y - cp.h / 2, "#66eadb", 18, 1.1);
        addPopup(cp.x + cp.w / 2, cp.y - cp.h - 14, "RELAY SYNCED", "#66eadb");
        toast("Relay checkpoint activated.");
        beepSequence([440, 660, 880]);
      }
    }
  }

  function collectItems() {
    const config = LEVELS[levelIndex];
    for (const orb of orbs) {
      if (!orb.taken && overlap(player, { x: orb.x - orb.r, y: orb.y - orb.r, w: orb.r * 2, h: orb.r * 2 })) {
        orb.taken = true;
        energy++;
        score += 100;
        player.dashCooldown = 0;
        burst(orb.x, orb.y, config.accent, 14);
        addPopup(orb.x, orb.y - 12, "+100", config.accent);
        tone(520 + energy * 24, 0.1, "triangle", 0.028);

        if (!portalAnnounced && energy >= config.target) {
          portalAnnounced = true;
          toast("Portal unlocked! Head to the exit.");
          addPopup(player.x + player.w / 2, player.y - 18, "PORTAL OPEN!", "#ffd36a");
          beepSequence([587, 740, 988]);
        }
        updateHud();
      }
    }

    for (const crystal of crystals) {
      if (!crystal.taken && overlap(player, { x: crystal.x - crystal.r, y: crystal.y - crystal.r, w: crystal.r * 2, h: crystal.r * 2 })) {
        crystal.taken = true;
        crystalsTaken++;
        score += 250;
        burst(crystal.x, crystal.y, "#ffd36a", 18, 1.15);
        addPopup(crystal.x, crystal.y - 12, "+250", "#ffd36a");
        tone(840, 0.16, "triangle", 0.032, 1180);
        toast("Bonus crystal +250");
        updateHud();
      }
    }
  }

  function hitHazard() {
    if (player.invulnerable > 0) return;
    for (const hazard of hazards) {
      // Slightly forgiving hitbox (3px inset) for fair platformer feel
      const box = { x: hazard.x + 3, y: hazard.y + 3, w: hazard.w - 6, h: hazard.h - 5 };
      if (overlap(player, box)) {
        lives--;
        hitsTaken++;
        player.invulnerable = 1.6;
        player.dashTicks = 0;
        player.vx = 0;
        player.vy = 0;
        player.standingOn = null;
        burst(player.x + player.w / 2, player.y + player.h / 2, "#ff7b9d", 20, 1.25);
        triggerShake(7, 0.28);
        tone(160, 0.22, "square", 0.028, 72);

        if (lives <= 0) {
          updateHud();
          gameOverScreen();
          return;
        }

        player.x = player.checkpointX;
        player.y = player.checkpointY;
        burst(player.x + player.w / 2, player.y + player.h / 2, "#a894ff", 12, 0.8);
        addPopup(player.x + player.w / 2, player.y - 12, "SHIELD HIT", "#ff7b9d");
        toast("Drone contact! Respawned at last relay.");
        updateHud();
        return;
      }
    }
  }

  function checkExit() {
    if (!overlap(player, exit)) return;
    const config = LEVELS[levelIndex];
    if (energy < config.target) {
      toast("Exit locked — recover " + (config.target - energy) + " more isotope cell(s).");
      player.x = Math.min(player.x, exit.x - player.w - 3);
      return;
    }

    const clearBonus = 500;
    const noHitBonus = hitsTaken === 0 ? 300 : 0;
    const speedBonus = elapsed <= config.parTime ? Math.round(((config.parTime - elapsed) / config.parTime) * 200) : 0;
    score += clearBonus + noHitBonus + speedBonus;

    let stars = 1;
    const allCrystals = crystalsTaken >= crystals.length;
    if (hitsTaken === 0 && allCrystals) stars = 3;
    else if (hitsTaken <= 1 || allCrystals) stars = 2;

    zoneStars[levelIndex] = Math.max(zoneStars[levelIndex] || 0, stars);
    persist("ip-stars", zoneStars);

    unlocked = Math.max(unlocked, Math.min(LEVELS.length, levelIndex + 2));
    persist("ip-unlocked", String(unlocked));
    setBest();

    if (levelIndex === LEVELS.length - 1) {
      beepSequence([523, 659, 784, 1046]);
    } else {
      beepSequence([520, 690, 880]);
    }
    completedScreen({ clearBonus, noHitBonus, speedBonus, stars });
  }

  function updateHazards(dt) {
    for (const h of hazards) {
      const prevX = h.x;
      h.phase += 0.033 * h.speed * dt;
      h.x = h.min + (h.max - h.min) * (0.5 + 0.5 * Math.sin(h.phase));
      h.dir = h.x >= prevX ? 1 : -1;
      if (h.kind === "aerial") {
        h.y = h.baseY + Math.sin(h.phase * 1.9) * 16;
      } else {
        h.y = FLOOR_Y - h.h - Math.abs(Math.sin(h.phase * 1.4)) * 20;
      }
    }
  }

  function updateAmbient(dt) {
    const config = LEVELS[levelIndex];
    for (const m of ambientMotes) {
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      if (m.x < 0) m.x += config.worldW;
      if (m.x > config.worldW) m.x -= config.worldW;
      if (m.y < 30) m.y = FLOOR_Y - 30;
      if (m.y > FLOOR_Y - 20) m.y = 35;
    }
  }

  function update(dt) {
    const config = LEVELS[levelIndex];
    elapsed += dt / 60;
    musicTimer += dt / 60;
    if (musicTimer >= 0.45) {
      musicTimer = 0;
      playMusicTick();
    }

    updatePlatforms(dt);
    moveAxis(dt);
    updateHazards(dt);
    checkJumpPads(dt);
    checkCheckpoints();
    collectItems();
    hitHazard();
    if (state !== "playing") return;
    checkExit();
    if (state !== "playing") return;

    updateAmbient(dt);

    for (const p of particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 0.05 * dt;
      p.life -= dt;
    }
    particles = particles.filter((p) => p.life > 0);

    for (const t of trail) t.life -= dt;
    trail = trail.filter((t) => t.life > 0);

    for (const pop of popups) {
      pop.y -= 0.6 * dt;
      pop.life -= dt;
    }
    popups = popups.filter((pop) => pop.life > 0);

    if (shakeTime > 0) {
      shakeTime = Math.max(0, shakeTime - dt / 60);
      if (shakeTime === 0) shakeIntensity = 0;
    }

    const lookAhead = player.facing * 42;
    const desired = Math.max(0, Math.min(config.worldW - VIEW_W, player.x - VIEW_W * 0.36 + lookAhead));
    cameraX += (desired - cameraX) * Math.min(1, 0.12 * dt);
    updateHud();
  }

  function loop(now) {
    if (state !== "playing") return;
    const dt = Math.min(2.2, Math.max(0.5, (now - lastTime) / 16.667));
    lastTime = now;
    update(dt);
    draw();
    if (state === "playing") animFrame = requestAnimationFrame(loop);
  }

  function rounded(x, y, w, h, r) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
  }

  function drawBackground() {
    const config = LEVELS[levelIndex];
    const gradient = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    gradient.addColorStop(0, config.sky[0]);
    gradient.addColorStop(1, config.sky[1]);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    // Far parallax architecture
    ctx.save();
    ctx.translate(-cameraX * 0.22, 0);

    if (config.theme === "lab") {
      // Research gantries & server pillars
      for (let i = 0; i < 14; i++) {
        const px = i * 175 + 30;
        ctx.fillStyle = "#9fc3ff0d";
        ctx.fillRect(px, 60, 48, FLOOR_Y - 60);
        ctx.fillStyle = config.accent + "1a";
        ctx.fillRect(px + 10, 90 + (i % 3) * 28, 28, 4);
        ctx.fillRect(px + 10, 145 + (i % 2) * 32, 28, 4);
      }
    } else if (config.theme === "cryo") {
      // Frosted glacial columns
      for (let i = 0; i < 14; i++) {
        const px = i * 170 + 25;
        ctx.fillStyle = "#b3dcff12";
        ctx.beginPath();
        ctx.moveTo(px, FLOOR_Y);
        ctx.lineTo(px + 18, 85 + (i % 3) * 40);
        ctx.lineTo(px + 54, 85 + (i % 3) * 40);
        ctx.lineTo(px + 72, FLOOR_Y);
        ctx.closePath();
        ctx.fill();
      }
    } else if (config.theme === "solar") {
      // Reactor core rings in distance
      for (let i = 0; i < 7; i++) {
        const cx = i * 320 + 180;
        const cy = 195 + (i % 2) * 35;
        ctx.strokeStyle = "#ffb36f1a";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(cx, cy, 74, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx, cy, 42, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else {
      // Quantum Core rotating rings
      const t = performance.now() / 1800;
      for (let i = 0; i < 8; i++) {
        const cx = i * 290 + 160;
        const cy = 185 + (i % 2) * 45;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(t + i);
        ctx.strokeStyle = "#ff83c122";
        ctx.lineWidth = 2;
        ctx.strokeRect(-48, -48, 96, 96);
        ctx.restore();
      }
    }

    ctx.strokeStyle = "#b6d2ff10";
    ctx.lineWidth = 1;
    for (let x = 0; x < config.worldW; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, VIEW_H);
      ctx.stroke();
    }
    ctx.restore();

    // Distant starlight / particles
    ctx.fillStyle = "#ffffff18";
    for (let i = 0; i < 54; i++) {
      const x = (i * 173 + 31 - cameraX * 0.38) % VIEW_W;
      const y = (i * 71 + 23) % 410;
      ctx.fillRect((x + VIEW_W) % VIEW_W, y, 2, 2);
    }
  }

  function drawWorld() {
    const config = LEVELS[levelIndex];
    const now = performance.now();
    ctx.save();
    ctx.translate(-cameraX, 0);

    // Ambient themed motes (frost / embers / sparks)
    ctx.fillStyle = config.accent + "55";
    for (const m of ambientMotes) {
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Floor deck
    ctx.fillStyle = "#12233d";
    ctx.fillRect(0, FLOOR_Y, config.worldW, VIEW_H - FLOOR_Y);
    ctx.fillStyle = config.accent;
    ctx.fillRect(0, FLOOR_Y, config.worldW, 4);
    ctx.fillStyle = "#7892b522";
    for (let x = 0; x < config.worldW; x += 48) {
      ctx.fillRect(x + 10, FLOOR_Y + 20, 24, 4);
    }

    // Platforms
    for (const p of platforms) {
      const moving = p.moveX !== 0 || p.moveY !== 0;
      ctx.shadowColor = config.accent;
      ctx.shadowBlur = moving ? 16 : 11;
      ctx.fillStyle = moving ? "#2d456b" : "#243959";
      rounded(p.x, p.y, p.w, p.h, 6);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = moving ? "#ffd36a" : config.accent;
      ctx.fillRect(p.x + 5, p.y, p.w - 10, 3);
      ctx.fillStyle = "#ffffff18";
      ctx.fillRect(p.x + 12, p.y + 8, p.w - 24, 2);
      if (moving) {
        ctx.fillStyle = "#ffd36a99";
        ctx.fillRect(p.x + p.w / 2 - 8, p.y + 11, 16, 2);
      }
    }

    // Jump pads
    for (const pad of jumpPads) {
      const glow = pad.pulse > 0 ? 18 : 10;
      ctx.save();
      ctx.shadowColor = "#66eadb";
      ctx.shadowBlur = glow;
      ctx.fillStyle = "#1b3350";
      rounded(pad.x, pad.y - 8, pad.w, 8, 4);
      ctx.fill();
      ctx.fillStyle = "#66eadb";
      rounded(pad.x + 4, pad.y - 11 - pad.pulse * 8, pad.w - 8, 5, 3);
      ctx.fill();
      ctx.restore();
    }

    // Checkpoints (Pantograph Relay Pylons)
    for (const cp of checkpoints) {
      const color = cp.active ? "#66eadb" : "#7083a6";
      ctx.save();
      ctx.fillStyle = "#243554";
      rounded(cp.x + 9, cp.y - cp.h + 14, 10, cp.h - 14, 3);
      ctx.fill();
      ctx.shadowColor = color;
      ctx.shadowBlur = cp.active ? 20 : 6;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(cp.x + 14, cp.y - cp.h + 12, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#eaffff";
      ctx.font = "9px 'DM Mono', monospace";
      ctx.textAlign = "center";
      ctx.fillText(cp.active ? "SYNCED" : "RELAY", cp.x + 14, cp.y - cp.h - 6);
      ctx.restore();
    }

    // Isotope Cells
    for (const orb of orbs) {
      if (orb.taken) continue;
      const y = orb.y + Math.sin(now / 260 + orb.phase) * 5;
      const glow = ctx.createRadialGradient(orb.x, y, 1, orb.x, y, 25);
      glow.addColorStop(0, config.accent + "99");
      glow.addColorStop(1, config.accent + "00");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(orb.x, y, 25, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#eaffff";
      ctx.beginPath();
      ctx.arc(orb.x, y, orb.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = config.accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(orb.x, y, orb.r + 4, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Bonus Crystals
    for (const c of crystals) {
      if (c.taken) continue;
      const y = c.y + Math.sin(now / 230 + c.phase) * 5;
      ctx.save();
      ctx.translate(c.x, y);
      ctx.rotate(now / 700 + c.phase);
      ctx.shadowColor = "#ffd36a";
      ctx.shadowBlur = 18;
      ctx.fillStyle = "#ffd36a";
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 ? 6 : 13;
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const x = Math.cos(a) * r;
        const yy = Math.sin(a) * r;
        i ? ctx.lineTo(x, yy) : ctx.moveTo(x, yy);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Drones (ground & aerial)
    for (const h of hazards) {
      ctx.save();
      const isAerial = h.kind === "aerial";
      const bodyColor = isAerial ? "#ff68b4" : "#ff789c";
      ctx.shadowColor = bodyColor;
      ctx.shadowBlur = 15;
      ctx.fillStyle = bodyColor;
      rounded(h.x, h.y, h.w, h.h, isAerial ? 11 : 7);
      ctx.fill();
      ctx.shadowBlur = 0;

      // Visor & scanning eye
      ctx.fillStyle = "#3c1737";
      ctx.fillRect(h.x + 6, h.y + 7, h.w - 12, 6);
      const eyeX = h.dir > 0 ? h.x + h.w - 13 : h.x + 8;
      ctx.fillStyle = "#fff1f6";
      ctx.fillRect(eyeX, h.y + 8, 5, 4);

      if (isAerial) {
        // Twin rotor arcs
        ctx.strokeStyle = "#ffd1eb";
        ctx.lineWidth = 2;
        const prop = 7 + Math.sin(now / 35) * 4;
        ctx.beginPath();
        ctx.moveTo(h.x + 8 - prop, h.y - 3);
        ctx.lineTo(h.x + 8 + prop, h.y - 3);
        ctx.moveTo(h.x + h.w - 8 - prop, h.y - 3);
        ctx.lineTo(h.x + h.w - 8 + prop, h.y - 3);
        ctx.stroke();
      } else {
        // Thruster glow under ground drone
        ctx.fillStyle = "#ff9bb788";
        ctx.fillRect(h.x + 9, h.y + h.h, h.w - 18, 3);
      }
      ctx.restore();
    }

    drawExit(now);

    // Dash afterimages
    for (const t of trail) {
      ctx.save();
      ctx.globalAlpha = (t.life / t.maxLife) * 0.42;
      ctx.fillStyle = t.color;
      rounded(t.x, t.y, t.w, t.h, 9);
      ctx.fill();
      ctx.restore();
    }

    drawPlayer();

    // Particles
    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;

    // Floating score/status popups
    for (const pop of popups) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pop.life / pop.maxLife);
      ctx.fillStyle = pop.color;
      ctx.font = "bold 11px 'DM Mono', monospace";
      ctx.textAlign = "center";
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    }

    ctx.restore();
  }

  function drawExit(now) {
    const config = LEVELS[levelIndex];
    const ready = energy >= config.target;
    const color = ready ? config.accent : "#71809c";
    ctx.save();
    ctx.shadowColor = color;
    ctx.shadowBlur = ready ? 24 : 8;
    ctx.strokeStyle = color;
    ctx.lineWidth = 4;
    rounded(exit.x, exit.y, exit.w, exit.h, 24);
    ctx.stroke();
    ctx.fillStyle = ready ? color + "33" : "#71809c22";
    ctx.fill();

    if (ready) {
      const pulseR = 10 + Math.sin(now / 180) * 4;
      ctx.strokeStyle = "#eaffff99";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(exit.x + exit.w / 2, exit.y + exit.h / 2, pulseR, pulseR * 1.5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = ready ? "#eaffff" : "#a8b5cc";
    ctx.font = "10px 'DM Mono', monospace";
    ctx.textAlign = "center";
    ctx.fillText(ready ? "EXIT OPEN" : "LOCKED", exit.x + exit.w / 2, exit.y - 10);
    ctx.restore();
  }

  function drawPlayer() {
    if (player.invulnerable > 0 && Math.floor(performance.now() / 90) % 2 === 0) return;
    const bob = player.onGround && Math.abs(player.vx) > 0.25 ? Math.sin(player.walk) * 2 : 0;
    const cx = player.x + player.w / 2;
    const by = player.y + player.h;

    ctx.save();
    ctx.translate(cx, by);
    ctx.scale(player.scaleX, player.scaleY);
    ctx.translate(-cx, -by);

    // Pantograph energy backpack
    const dashReady = player.dashCooldown <= 0;
    const packX = player.facing > 0 ? player.x - 5 : player.x + player.w - 2;
    ctx.fillStyle = "#263b5e";
    rounded(packX, player.y + 13 + bob, 7, 20, 3);
    ctx.fill();
    ctx.fillStyle = dashReady ? LEVELS[levelIndex].accent : "#6d7d9c";
    ctx.fillRect(packX + 2, player.y + 16 + bob, 3, 14);

    // Body
    ctx.shadowColor = player.dashTicks > 0 ? LEVELS[levelIndex].accent : "#b49cff";
    ctx.shadowBlur = player.dashTicks > 0 ? 24 : 18;
    const g = ctx.createLinearGradient(player.x, player.y, player.x + player.w, player.y + player.h);
    g.addColorStop(0, "#e5ddff");
    g.addColorStop(1, "#8972f2");
    ctx.fillStyle = g;
    rounded(player.x, player.y + bob, player.w, player.h - 4, 9);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Visor
    ctx.fillStyle = "#172044";
    const visorOffset = player.facing > 0 ? 3 : -1;
    rounded(player.x + 5 + visorOffset, player.y + 10 + bob, 18, 9, 4);
    ctx.fill();
    ctx.fillStyle = "#66eadb";
    ctx.fillRect(player.x + 8 + visorOffset * 1.5, player.y + 13 + bob, 5, 3);
    ctx.fillRect(player.x + 15 + visorOffset * 1.5, player.y + 13 + bob, 5, 3);

    // Chest core stripe
    ctx.fillStyle = LEVELS[levelIndex].accent;
    ctx.fillRect(player.x + 10, player.y + 25 + bob, 10, 3);

    // Legs
    ctx.fillStyle = "#c5b8ff";
    const leg = player.onGround && Math.abs(player.vx) > 0.2 ? Math.sin(player.walk) * 3 : 0;
    ctx.fillRect(player.x + 5, player.y + 40 + bob, 7, 6 + leg);
    ctx.fillRect(player.x + 18, player.y + 40 + bob, 7, 6 - leg);
    ctx.restore();
  }

  function drawZoneRadar() {
    const config = LEVELS[levelIndex];
    const barW = 200;
    const barH = 6;
    const barX = VIEW_W / 2 - barW / 2;
    const barY = 14;

    ctx.save();
    ctx.fillStyle = "#081224cc";
    rounded(barX - 8, barY - 6, barW + 16, barH + 12, 8);
    ctx.fill();
    ctx.fillStyle = "#2b3e61";
    rounded(barX, barY, barW, barH, 3);
    ctx.fill();

    // Uncollected isotope dots
    for (const orb of orbs) {
      if (orb.taken) continue;
      const ox = barX + (orb.x / config.worldW) * barW;
      ctx.fillStyle = config.accent;
      ctx.fillRect(ox - 1, barY + 1, 2, 4);
    }

    // Exit marker
    const ex = barX + (exit.x / config.worldW) * barW;
    ctx.fillStyle = energy >= config.target ? "#ffd36a" : "#93a4c4";
    ctx.fillRect(ex - 2, barY - 1, 4, 8);

    // Player marker
    const px = barX + ((player.x + player.w / 2) / config.worldW) * barW;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(px, barY + barH / 2, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function draw() {
    if (!player) return;
    ctx.save();
    if (shakeTime > 0 && shakeOn && !REDUCED_MOTION) {
      const dx = (Math.random() - 0.5) * shakeIntensity * 2;
      const dy = (Math.random() - 0.5) * shakeIntensity * 2;
      ctx.translate(dx, dy);
    }
    drawBackground();
    drawWorld();
    ctx.restore();

    ctx.fillStyle = "#e4edff";
    ctx.font = "11px 'DM Mono', monospace";
    ctx.fillText("ZONE 0" + (levelIndex + 1) + "  /  " + LEVELS[levelIndex].name, 18, 22);
    drawZoneRadar();
    ctx.fillStyle = "#b4c3dd";
    ctx.textAlign = "right";
    ctx.fillText("ISOTOPES " + energy + " / " + LEVELS[levelIndex].target, VIEW_W - 18, 22);
    ctx.textAlign = "left";
  }

  function toggleSound() {
    soundOn = !soundOn;
    persist("ip-sound", String(soundOn));
    updateAudioButtons();
    if (soundOn) tone(650, 0.09, "triangle", 0.025);
  }

  function toggleMusic() {
    musicOn = !musicOn;
    persist("ip-music", String(musicOn));
    updateAudioButtons();
    if (musicOn) playMusicTick();
  }

  function toggleFullscreen() {
    try {
      if (!document.fullscreenElement) {
        ui.shell.requestFullscreen();
      } else {
        document.exitFullscreen();
      }
    } catch (_) {}
  }

  function handleAction(action, target) {
    tone(420, 0.04, "sine", 0.012);
    switch (action) {
      case "start": startMission(); break;
      case "select": levelSelect(); break;
      case "level": beginSelected(Number(target.dataset.level), false); break;
      case "instructions": instructions(); break;
      case "settings": settings(); break;
      case "menu": mainMenu(); break;
      case "resume": resume(); break;
      case "restart":
      case "retry": restartLevel(); break;
      case "next": beginSelected(Math.min(LEVELS.length - 1, levelIndex + 1), true); break;
      case "sound": toggleSound(); settings(); break;
      case "music": toggleMusic(); settings(); break;
      case "shake":
        shakeOn = !shakeOn;
        persist("ip-shake", String(shakeOn));
        settings();
        break;
      case "resetProgress":
        if (!confirmReset) {
          confirmReset = true;
          settings();
        } else {
          confirmReset = false;
          best = 0;
          unlocked = 1;
          zoneStars = [0, 0, 0, 0];
          persist("ip-best", "0");
          persist("ip-unlocked", "1");
          persist("ip-stars", zoneStars);
          updateHud();
          toast("Saved progress cleared.");
          settings();
        }
        break;
    }
  }

  ui.card.addEventListener("click", (event) => {
    const target = event.target.closest("[data-action]");
    if (target && !target.disabled) handleAction(target.dataset.action, target);
  });
  ui.pause.addEventListener("click", () => {
    if (state === "playing") pauseScreen();
    else if (state === "paused") resume();
  });
  ui.restart.addEventListener("click", () => {
    if (state === "playing" || state === "paused" || state === "gameover") restartLevel();
    else startMission();
  });
  ui.menu.addEventListener("click", mainMenu);
  ui.sound.addEventListener("click", toggleSound);
  ui.music.addEventListener("click", toggleMusic);
  ui.fullscreen.addEventListener("click", toggleFullscreen);
  $("home-link").addEventListener("click", (event) => {
    event.preventDefault();
    mainMenu();
  });

  document.querySelectorAll(".touch-button").forEach((btn) => {
    const control = btn.dataset.control;
    const down = (event) => {
      event.preventDefault();
      btn.classList.add("pressed");
      if (control === "jump") triggerJump();
      else if (control === "dash") triggerDash();
      else touch.add(control);
      if (btn.setPointerCapture && event.pointerId !== undefined) btn.setPointerCapture(event.pointerId);
    };
    const up = (event) => {
      event.preventDefault();
      btn.classList.remove("pressed");
      if (control === "jump") releaseJump();
      else touch.delete(control);
    };
    btn.addEventListener("pointerdown", down);
    btn.addEventListener("pointerup", up);
    btn.addEventListener("pointercancel", up);
    btn.addEventListener("lostpointercapture", up);
  });

  window.addEventListener("keydown", (event) => {
    const key = event.key;
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", " ", "Spacebar"].includes(key)) {
      event.preventDefault();
    }
    if (key === "Escape" || ((key === "p" || key === "P") && (state === "playing" || state === "paused"))) {
      if (state === "playing") pauseScreen();
      else if (state === "paused") resume();
      return;
    }
    if ((key === "r" || key === "R") && (state === "playing" || state === "paused" || state === "gameover")) {
      restartLevel();
      return;
    }
    if ((key === "m" || key === "M") && !event.repeat) {
      toggleSound();
      return;
    }
    if ((key === "f" || key === "F") && !event.repeat) {
      toggleFullscreen();
      return;
    }
    if (["ArrowLeft", "a", "A"].includes(key)) input.add("left");
    if (["ArrowRight", "d", "D"].includes(key)) input.add("right");
    if ([" ", "ArrowUp", "w", "W"].includes(key) && !event.repeat) triggerJump();
    if (["Shift", "j", "J", "k", "K"].includes(key) && !event.repeat) triggerDash();
    if ((key === "Enter" || key === " ") && !ui.layer.classList.contains("hidden")) {
      const primary = ui.card.querySelector(".primary-button");
      if (primary && !["settings", "instructions"].includes(state)) primary.click();
    }
  });

  window.addEventListener("keyup", (event) => {
    const key = event.key;
    if (["ArrowLeft", "a", "A"].includes(key)) input.delete("left");
    if (["ArrowRight", "d", "D"].includes(key)) input.delete("right");
    if ([" ", "ArrowUp", "w", "W"].includes(key)) releaseJump();
  });

  window.addEventListener("blur", () => {
    input.clear();
    touch.clear();
    if (state === "playing") pauseScreen();
  });

  loadLevel(0, true);
  updateAudioButtons();
  mainMenu();
  updateHud();
})();
