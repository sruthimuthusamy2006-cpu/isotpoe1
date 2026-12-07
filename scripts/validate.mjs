import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const css = fs.readFileSync(path.join(root, "style.css"), "utf8");
const js = fs.readFileSync(path.join(root, "game.js"), "utf8");
const readme = fs.readFileSync(path.join(root, "README.md"), "utf8");

// 1. Validate required zones, functions, HTML IDs, CSS selectors, and docs
for (const zone of ["NEON LAB", "CRYO VAULT", "SOLAR REACTOR", "QUANTUM CORE"]) {
  assert.ok(js.includes(zone), "Missing zone configuration: " + zone);
}
for (const fn of [
  "function mainMenu",
  "function levelSelect",
  "function instructions",
  "function settings",
  "function pauseScreen",
  "function gameOverScreen",
  "function completedScreen",
  "function checkExit",
  "function restartLevel"
]) {
  assert.ok(js.includes(fn), "Missing game feature: " + fn);
}
for (const id of ["game", "screen-layer", "score", "energy", "lives", "level", "best-score", "dash-meter", "timer"]) {
  assert.ok(html.includes('id="' + id + '"'), "Missing HTML element: " + id);
}
assert.ok(css.includes(".touch-controls"), "Missing touch-control styles");
assert.ok(readme.includes("Quantum Core"), "README does not document the final zone");

// 2. Run headless DOM smoke test on game.js to verify runtime initialization and state transitions
const makeEl = (id = "") => {
  const classes = new Set();
  const attrs = {};
  const listeners = {};
  const el = {
    id,
    width: 960,
    height: 540,
    textContent: "",
    innerHTML: "",
    style: {},
    dataset: {},
    disabled: false,
    scrollTop: 0,
    classList: {
      add: (...c) => c.forEach((n) => classes.add(n)),
      remove: (...c) => c.forEach((n) => classes.delete(n)),
      toggle: (n, force) => (force === undefined ? (classes.has(n) ? classes.delete(n) : classes.add(n)) : force ? classes.add(n) : classes.delete(n)),
      contains: (n) => classes.has(n)
    },
    setAttribute: (k, v) => { attrs[k] = String(v); },
    getAttribute: (k) => attrs[k] || null,
    addEventListener: (ev, fn) => { listeners[ev] = listeners[ev] || []; listeners[ev].push(fn); },
    dispatchClick: () => (listeners.click || []).forEach((fn) => fn({ preventDefault: () => {}, target: el })),
    querySelector: () => null,
    getContext: () => ({
      save: () => {}, restore: () => {}, translate: () => {}, scale: () => {}, rotate: () => {},
      beginPath: () => {}, closePath: () => {}, moveTo: () => {}, lineTo: () => {}, arc: () => {},
      ellipse: () => {}, roundRect: () => {}, rect: () => {}, fill: () => {}, stroke: () => {},
      fillRect: () => {}, strokeRect: () => {}, fillText: () => {},
      createLinearGradient: () => ({ addColorStop: () => {} }),
      createRadialGradient: () => ({ addColorStop: () => {} })
    })
  };
  return el;
};

const elements = new Map();
for (const id of [
  "game", "game-shell", "score", "energy", "dash-meter", "lives", "timer", "level",
  "best-score", "screen-layer", "screen-card", "pause-button", "restart-button",
  "menu-button", "header-sound", "header-music", "fullscreen-button", "toast", "home-link"
]) {
  elements.set(id, makeEl(id));
}

const storage = new Map();
const windowListeners = {};
const sandbox = {
  console,
  Math,
  Number,
  String,
  Array,
  JSON,
  Set,
  performance: { now: () => 1000 },
  requestAnimationFrame: () => 1,
  cancelAnimationFrame: () => {},
  localStorage: {
    getItem: (k) => (storage.has(k) ? storage.get(k) : null),
    setItem: (k, v) => storage.set(k, String(v))
  },
  document: {
    getElementById: (id) => elements.get(id) || makeEl(id),
    querySelectorAll: () => [],
    fullscreenElement: null,
    exitFullscreen: () => {}
  },
  window: {
    matchMedia: () => ({ matches: false }),
    setTimeout: () => 1,
    clearTimeout: () => {},
    addEventListener: (ev, fn) => {
      windowListeners[ev] = windowListeners[ev] || [];
      windowListeners[ev].push(fn);
    }
  }
};
sandbox.window.window = sandbox.window;
sandbox.window.document = sandbox.document;
sandbox.window.localStorage = sandbox.localStorage;
sandbox.window.performance = sandbox.performance;

vm.runInNewContext(js, sandbox, { filename: "game.js" });

assert.equal(elements.get("level").textContent, "01 / 04", "Initial HUD level should be 01 / 04");
assert.ok(elements.get("screen-card").innerHTML.includes("Isotope Pantograph"), "Main menu should render on startup");
assert.equal(elements.get("pause-button").disabled, true, "Pause button should be disabled on main menu");

console.log("All validation checks passed: syntax, 4 zones, UI screens, HUD, touch controls, and runtime initialization.");
