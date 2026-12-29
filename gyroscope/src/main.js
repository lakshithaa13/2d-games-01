/**
 * main.js
 * Entry point: manages full GYROFORGE screen navigation, canvas, and main loop.
 */
import { GyroscopeGame } from "./game.js";
import { InputHandler } from "./input.js";
import { ForgeAudio } from "./audio.js";

// Chamber definitions & individual briefings
const CHAMBERS = {
  crucible: {
    name: "I. The Awakening",
    desc: "A wide, hazard-free forge chamber designed to introduce movement, jumping, Aether nodes, ring collection, and gyroscope alignment.",
    speed: 4.5,
    steps: [
      "Jump across the wide brass platforms to activate all 4 Aether Nodes.",
      "Collect all 2 Outer (brass) and 2 Inner (copper) Rings.",
      "Rotate the Outer (Q/E) and Inner (Z/C) rings until ALIGNED.",
    ],
  },
  pendulum: {
    name: "II. Reversed Chamber",
    desc: "The mechanical conveyor belt reverses whenever an Aether node powers up. Dodge simple gears and pistons while aligning the forge.",
    speed: 6.4,
    steps: [
      "Activate your first Aether Node to reverse the conveyor belt.",
      "Rotate the Outer (Q/E) and Inner (Z/C) rings until ALIGNED.",
      "Activate all remaining Aether Nodes to complete the chamber.",
    ],
  },
  ember: {
    name: "III. Turbulent Winds",
    desc: "Strong oscillating forge drafts push across the chamber. Align the gyroscope rings to calm the wind before finishing the nodes.",
    speed: 7.4,
    steps: [
      "Watch the wind direction indicator and align the rings (Q/E & Z/C).",
      "Move carefully against the draft and activate all 4 Aether Nodes.",
    ],
  },
  unstable: {
    name: "IV. The Unstable Forge",
    desc: "Dark-iron platforms shake and collapse briefly after you step on them. Use the stable center anchor and telegraphed piston timing.",
    speed: 7.0,
    steps: [
      "Align the Outer (Q/E) and Inner (Z/C) rings to improve platform stability.",
      "Jump across the unstable platforms and activate all 4 Aether Nodes.",
    ],
  },
  grand: {
    name: "V. The Grand Gyro",
    desc: "The final trial inside the obsidian forge. Master conveyor reversal, ring alignment, patrolling gears, and two slow telegraphed pistons.",
    speed: 7.6,
    steps: [
      "Activate an Aether Node to reverse the conveyor belt.",
      "Align the Outer (Q/E) and Inner (Z/C) gyroscope rings.",
      "Activate all 5 Aether Nodes while avoiding gears and both pistons.",
    ],
  },
};

// Explicit game state management enum
const GAME_STATES = {
  MENU: "MENU",
  HOW_TO: "HOW_TO",
  CONTROLS: "CONTROLS",
  CHAMBER_BRIEFING: "CHAMBER_BRIEFING",
  LEVEL_SELECT: "LEVEL_SELECT",
  SETTINGS: "SETTINGS",
  PLAYING: "PLAYING",
  PAUSED: "PAUSED",
  LEVEL_COMPLETE: "LEVEL_COMPLETE",
  EXITED: "EXITED",
};

const SCREEN_TO_STATE = {
  homeScreen: GAME_STATES.MENU,
  instructionsScreen: GAME_STATES.HOW_TO,
  controlsScreen: GAME_STATES.CONTROLS,
  briefingScreen: GAME_STATES.CHAMBER_BRIEFING,
  chambersScreen: GAME_STATES.LEVEL_SELECT,
  settingsScreen: GAME_STATES.SETTINGS,
  gameScreen: GAME_STATES.PLAYING,
  levelCompleteScreen: GAME_STATES.LEVEL_COMPLETE,
  exitScreen: GAME_STATES.EXITED,
};

let currentState = GAME_STATES.MENU;

const CHAMBER_ORDER = ["crucible", "pendulum", "ember", "unstable", "grand"];
let unlockedCount = 1; // Only Chamber 1 unlocked initially
let completedChambers = new Set();
let selectedChamberKey = "crucible";
let inGame = false;
let completionShownForRun = false;

// Screen map
const screens = {
  homeScreen: document.getElementById("homeScreen"),
  briefingScreen: document.getElementById("briefingScreen"),
  instructionsScreen: document.getElementById("instructionsScreen"),
  controlsScreen: document.getElementById("controlsScreen"),
  chambersScreen: document.getElementById("chambersScreen"),
  settingsScreen: document.getElementById("settingsScreen"),
  exitScreen: document.getElementById("exitScreen"),
  levelCompleteScreen: document.getElementById("levelCompleteScreen"),
  gameScreen: document.getElementById("gameScreen"),
};

const completeChamberName = document.getElementById("completeChamberName");
const completeSummary = document.getElementById("completeSummary");
const nextChamberBtn = document.getElementById("nextChamberBtn");
const replayChamberBtn = document.getElementById("replayChamberBtn");

// Briefing & header labels
const briefingChamberName = document.getElementById("briefingChamberName");
const briefingChamberDesc = document.getElementById("briefingChamberDesc");
const briefingSteps = document.getElementById("briefingSteps");
const activeChamberLabel = document.getElementById("activeChamberLabel");

// Game elements
const canvas = document.getElementById("gameCanvas");
const hudElements = {
  stability: document.getElementById("stability"),
  alignment: document.getElementById("alignmentStatus"),
  aether: document.getElementById("aetherProgress"),
  outerRing: document.getElementById("outerRingProgress"),
  innerRing: document.getElementById("innerRingProgress"),
  score: document.getElementById("scoreValue"),
};
const toggleSpinBtn = document.getElementById("toggleSpinBtn");
const resetBtn = document.getElementById("resetBtn");
const homeBtn = document.getElementById("homeBtn");
const rotorSpeedSelect = document.getElementById("rotorSpeedSelect");

const input = new InputHandler(canvas);
const game = new GyroscopeGame(canvas, hudElements);
const audio = new ForgeAudio();

function refreshChamberCards() {
  document.querySelectorAll(".chamber-card").forEach((card) => {
    const key = card.getAttribute("data-chamber");
    const index = CHAMBER_ORDER.indexOf(key);
    const unlocked = index < unlockedCount;
    const done = completedChambers.has(key);

    card.classList.toggle("locked", !unlocked);
    card.classList.toggle("selected", key === selectedChamberKey);
    card.disabled = !unlocked;

    const tag = card.querySelector("span");
    if (tag) {
      if (!unlocked) {
        tag.textContent = "Locked — complete the previous chamber to unlock.";
      } else if (done) {
        tag.textContent = `${CHAMBERS[key].desc.split(".")[0]} — ✓ Completed`;
      }
    }
  });
}

function showScreen(screenId) {
  currentState = SCREEN_TO_STATE[screenId] || GAME_STATES.MENU;
  inGame = screenId === "gameScreen";
  if (screenId === "chambersScreen") {
    refreshChamberCards();
  }
  Object.entries(screens).forEach(([id, el]) => {
    el.classList.toggle("hidden", id !== screenId);
  });
}

function updateBriefingText() {
  const chamber = CHAMBERS[selectedChamberKey];
  briefingChamberName.textContent = chamber.name;
  briefingChamberDesc.textContent = chamber.desc;
  briefingSteps.innerHTML = chamber.steps.map((s) => `<li>${s}</li>`).join("");
  activeChamberLabel.textContent = `${chamber.name} — Arrow Keys, WASD, or Drag`;
}

function launchGame() {
  const chamber = CHAMBERS[selectedChamberKey];
  completionShownForRun = false;
  lastActivatedNodes = 0;
  lastCollectedRings = 0;
  game.setChamber(selectedChamberKey);
  game.rotorSpeed = Number(rotorSpeedSelect.value) || chamber.speed;
  game.paused = false;
  toggleSpinBtn.textContent = "Pause";
  game.reset();
  updateBriefingText();
  showScreen("gameScreen");
}

// Home page button navigation
document.getElementById("playBtn").addEventListener("click", () => {
  updateBriefingText();
  showScreen("briefingScreen");
});
document.getElementById("howToPlayBtn").addEventListener("click", () => showScreen("instructionsScreen"));
document.getElementById("controlsBtn").addEventListener("click", () => showScreen("controlsScreen"));
document.getElementById("chambersBtn").addEventListener("click", () => showScreen("chambersScreen"));
document.getElementById("settingsBtn").addEventListener("click", () => showScreen("settingsScreen"));
document.getElementById("exitBtn").addEventListener("click", () => showScreen("exitScreen"));

// Generic [data-nav] back/forward buttons
document.querySelectorAll("[data-nav]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const target = btn.getAttribute("data-nav");
    if (target === "briefingScreen") updateBriefingText();
    showScreen(target);
  });
});

// Launch from Chamber Briefing
document.getElementById("launchChamberBtn").addEventListener("click", launchGame);

// Chamber selection cards (only unlocked chambers are selectable; routes through Briefing)
document.querySelectorAll(".chamber-card").forEach((card) => {
  card.addEventListener("click", () => {
    const key = card.getAttribute("data-chamber");
    const index = CHAMBER_ORDER.indexOf(key);
    if (index >= unlockedCount) return;
    selectedChamberKey = key;
    refreshChamberCards();
    updateBriefingText();
  });
});

// Settings: live rotor speed update
rotorSpeedSelect.addEventListener("change", () => {
  game.rotorSpeed = Number(rotorSpeedSelect.value);
});

// Game screen controls
toggleSpinBtn.addEventListener("click", () => {
  const isPaused = game.togglePause();
  currentState = isPaused ? GAME_STATES.PAUSED : GAME_STATES.PLAYING;
  toggleSpinBtn.textContent = isPaused ? "Resume" : "Pause";
});

// Level Complete manual actions (no auto-skip)
nextChamberBtn.addEventListener("click", () => {
  const currentIdx = CHAMBER_ORDER.indexOf(selectedChamberKey);
  if (currentIdx + 1 < CHAMBER_ORDER.length) {
    selectedChamberKey = CHAMBER_ORDER[currentIdx + 1];
    updateBriefingText();
    showScreen("briefingScreen");
  } else {
    showScreen("chambersScreen");
  }
});

replayChamberBtn.addEventListener("click", () => {
  launchGame();
});

resetBtn.addEventListener("click", () => {
  game.reset();
});

homeBtn.addEventListener("click", () => {
  showScreen("homeScreen");
});

window.addEventListener("keydown", (event) => {
  const code = event.code;

  // Chamber quick-select shortcuts (1-5 unlocked)
  if (
    code === "Digit1" ||
    code === "Digit2" ||
    code === "Digit3" ||
    code === "Digit4" ||
    code === "Digit5"
  ) {
    const map = {
      Digit1: "crucible",
      Digit2: "pendulum",
      Digit3: "ember",
      Digit4: "unstable",
      Digit5: "grand",
    };
    const key = map[code];
    const idx = CHAMBER_ORDER.indexOf(key);
    if (idx >= unlockedCount) return; // Prevent skipping locked chambers
    selectedChamberKey = key;
    refreshChamberCards();
    updateBriefingText();
    if (!inGame) {
      showScreen("briefingScreen");
    }
    return;
  }

  if (!inGame) return;

  if (code === "KeyR") {
    game.reset();
  } else if (code === "KeyP" || code === "Space") {
    if (code === "KeyP") {
      const isPaused = game.togglePause();
      toggleSpinBtn.textContent = isPaused ? "Resume" : "Pause";
    }
  } else if (code === "KeyH") {
    showScreen("homeScreen");
  } else if (code === "KeyM") {
    const muted = audio.toggleMute();
    activeChamberLabel.textContent = `${CHAMBERS[selectedChamberKey].name}${muted ? " [MUTED]" : ""} — Arrow Keys, WASD, or Drag`;
  } else if (code === "KeyW" || code === "ArrowUp" || code === "Space") {
    audio.playJump();
  } else if (code === "KeyQ" || code === "KeyE") {
    audio.playGearTick(150);
  } else if (code === "KeyZ" || code === "KeyC") {
    audio.playGearTick(220);
  }
});

// Main loop
let lastTime = performance.now();

let lastActivatedNodes = 0;
let lastCollectedRings = 0;

function loop(now) {
  const dt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;

  if (inGame) {
    game.update(dt, input.getTiltInput(), input.keys);
    game.draw();

    // Audio feedback for Aether node activations and ring collections
    const nodesNow = game.aetherNodes.filter((n) => n.activated).length;
    if (nodesNow > lastActivatedNodes) {
      audio.playNodeActivate();
    }
    lastActivatedNodes = nodesNow;

    const ringsNow = game.ringCollectibles.filter((r) => r.collected).length;
    if (ringsNow > lastCollectedRings) {
      audio.playRingCollect();
    }
    lastCollectedRings = ringsNow;

    // Check sequential chamber completion (unlocks next chamber & enters LEVEL_COMPLETE manually)
    if (!completionShownForRun && game.isChamberComplete()) {
      completionShownForRun = true;
      audio.playChamberComplete();
      completedChambers.add(selectedChamberKey);
      const currentIdx = CHAMBER_ORDER.indexOf(selectedChamberKey);
      const hasNext = currentIdx + 1 < CHAMBER_ORDER.length;
      if (hasNext && currentIdx + 1 >= unlockedCount) {
        unlockedCount = currentIdx + 2;
      }
      refreshChamberCards();

      // Transition to LEVEL_COMPLETE state without auto-skipping into the next chamber
      completeChamberName.textContent = CHAMBERS[selectedChamberKey].name;
      completeSummary.textContent = hasNext
        ? `Unlocked ${CHAMBERS[CHAMBER_ORDER[currentIdx + 1]].name}. Click Next Chamber Briefing when ready.`
        : "You completed all five chambers of GYROFORGE!";
      nextChamberBtn.classList.toggle("hidden", !hasNext);
      showScreen("levelCompleteScreen");
    }
  }

  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
