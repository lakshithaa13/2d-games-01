/**
 * main.js
 * Entry point: manages full GYROFORGE screen navigation, canvas, and main loop.
 */
import { GyroscopeGame } from "./game.js";
import { InputHandler } from "./input.js";

// Chamber definitions
const CHAMBERS = {
  crucible: {
    name: "I. The Awakening",
    desc: "A wide, hazard-free forge chamber. Follow the 3 sequential objectives: activate Aether nodes, collect rings, and align the outer gyroscope ring.",
    speed: 4.5,
  },
  pendulum: {
    name: "II. Reversed Chamber",
    desc: "Reverse the mechanical conveyor belt, align the gyroscope rings, and activate all Aether nodes amid simple forge obstacles.",
    speed: 6.4,
  },
  ember: {
    name: "III. Turbulent Winds",
    desc: "Strong forge drafts sweep across the chamber. Align the gyroscope rings to calm the winds and activate all Aether nodes.",
    speed: 7.4,
  },
  unstable: {
    name: "IV. The Unstable Forge",
    desc: "Shaking iron platforms require steady balance. Align the gyroscope rings to stabilize them and activate all Aether nodes.",
    speed: 7.0,
  },
  grand: {
    name: "V. The Grand Gyro",
    desc: "The final forge trial. Reverse the conveyor, align the gyroscope rings, and activate all 5 Aether nodes while dodging moving gears and two slow pistons.",
    speed: 7.6,
  },
};

let selectedChamberKey = "crucible";
let inGame = false;

// Screen map
const screens = {
  homeScreen: document.getElementById("homeScreen"),
  briefingScreen: document.getElementById("briefingScreen"),
  instructionsScreen: document.getElementById("instructionsScreen"),
  controlsScreen: document.getElementById("controlsScreen"),
  chambersScreen: document.getElementById("chambersScreen"),
  settingsScreen: document.getElementById("settingsScreen"),
  exitScreen: document.getElementById("exitScreen"),
  gameScreen: document.getElementById("gameScreen"),
};

// Briefing & header labels
const briefingChamberName = document.getElementById("briefingChamberName");
const briefingChamberDesc = document.getElementById("briefingChamberDesc");
const activeChamberLabel = document.getElementById("activeChamberLabel");

// Game elements
const canvas = document.getElementById("gameCanvas");
const hudElements = {
  tiltX: document.getElementById("tiltX"),
  tiltY: document.getElementById("tiltY"),
  stability: document.getElementById("stability"),
  alignment: document.getElementById("alignmentStatus"),
  aether: document.getElementById("aetherProgress"),
  rings: document.getElementById("ringProgress"),
};
const toggleSpinBtn = document.getElementById("toggleSpinBtn");
const resetBtn = document.getElementById("resetBtn");
const homeBtn = document.getElementById("homeBtn");
const rotorSpeedSelect = document.getElementById("rotorSpeedSelect");

const input = new InputHandler(canvas);
const game = new GyroscopeGame(canvas, hudElements);

function showScreen(screenId) {
  inGame = screenId === "gameScreen";
  Object.entries(screens).forEach(([id, el]) => {
    el.classList.toggle("hidden", id !== screenId);
  });
}

function updateBriefingText() {
  const chamber = CHAMBERS[selectedChamberKey];
  briefingChamberName.textContent = chamber.name;
  briefingChamberDesc.textContent = chamber.desc;
  activeChamberLabel.textContent = `${chamber.name} — Arrow Keys, WASD, or Drag`;
}

function launchGame() {
  const chamber = CHAMBERS[selectedChamberKey];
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

// Chamber selection cards
document.querySelectorAll(".chamber-card").forEach((card) => {
  card.addEventListener("click", () => {
    selectedChamberKey = card.getAttribute("data-chamber");
    document.querySelectorAll(".chamber-card").forEach((c) => c.classList.remove("selected"));
    card.classList.add("selected");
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
  toggleSpinBtn.textContent = isPaused ? "Resume" : "Pause";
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
    selectedChamberKey = map[code];
    document.querySelectorAll(".chamber-card").forEach((c) => {
      c.classList.toggle("selected", c.getAttribute("data-chamber") === selectedChamberKey);
    });
    updateBriefingText();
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
    // Mute toggle placeholder for future Web Audio support
    activeChamberLabel.title = "Audio mute toggled (M)";
  }
});

// Main loop
let lastTime = performance.now();

function loop(now) {
  const dt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;

  if (inGame) {
    game.update(dt, input.getTiltInput(), input.keys);
    game.draw();
  }

  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
