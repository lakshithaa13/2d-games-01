/**
 * main.js
 * Entry point: manages the GYROFORGE Home Page, modals, canvas, and main loop.
 */
import { GyroscopeGame } from "./game.js";
import { InputHandler } from "./input.js";

// Screens
const homeScreen = document.getElementById("homeScreen");
const gameScreen = document.getElementById("gameScreen");

// Home page buttons
const playBtn = document.getElementById("playBtn");
const howToPlayBtn = document.getElementById("howToPlayBtn");
const controlsBtn = document.getElementById("controlsBtn");
const chambersBtn = document.getElementById("chambersBtn");
const settingsBtn = document.getElementById("settingsBtn");
const exitBtn = document.getElementById("exitBtn");

// Game screen elements
const canvas = document.getElementById("gameCanvas");
const hudElements = {
  tiltX: document.getElementById("tiltX"),
  tiltY: document.getElementById("tiltY"),
  stability: document.getElementById("stability"),
};
const toggleSpinBtn = document.getElementById("toggleSpinBtn");
const resetBtn = document.getElementById("resetBtn");
const homeBtn = document.getElementById("homeBtn");

// Modal elements
const modalBackdrop = document.getElementById("modalBackdrop");
const modalTitle = document.getElementById("modalTitle");
const modalBody = document.getElementById("modalBody");
const modalCloseBtn = document.getElementById("modalCloseBtn");

// Initialize systems
const input = new InputHandler(canvas);
const game = new GyroscopeGame(canvas, hudElements);
let inGame = false;

function showModal(title, htmlContent) {
  modalTitle.textContent = title;
  modalBody.innerHTML = htmlContent;
  modalBackdrop.classList.remove("hidden");
}

function closeModal() {
  modalBackdrop.classList.add("hidden");
}

modalCloseBtn.addEventListener("click", closeModal);
modalBackdrop.addEventListener("click", (event) => {
  if (event.target === modalBackdrop) closeModal();
});

function startGame() {
  inGame = true;
  homeScreen.classList.add("hidden");
  gameScreen.classList.remove("hidden");
  game.paused = false;
  toggleSpinBtn.textContent = "Pause";
  game.reset();
}

function returnHome() {
  inGame = false;
  gameScreen.classList.add("hidden");
  homeScreen.classList.remove("hidden");
}

// Home menu button handlers
playBtn.addEventListener("click", startGame);
homeBtn.addEventListener("click", returnHome);

howToPlayBtn.addEventListener("click", () => {
  showModal(
    "How to Play",
    `<ul>
      <li>Use gentle counter-movements to keep the spinning brass core centered.</li>
      <li>Watch the <strong>Stability</strong> readout — tilting too far lowers stability.</li>
      <li>Press <strong>Pause</strong> or <strong>Space</strong> at any time to freeze the forge.</li>
      <li>Press <strong>Reset</strong> or <strong>R</strong> to re-center the gyroscope.</li>
    </ul>`
  );
});

controlsBtn.addEventListener("click", () => {
  showModal(
    "Controls",
    `<ul>
      <li><strong>Arrow Keys / WASD</strong> — Tilt the gyroscope rings</li>
      <li><strong>Pointer / Touch Drag</strong> — Apply smooth manual torque</li>
      <li><strong>Space</strong> — Pause or resume the simulation</li>
      <li><strong>R</strong> — Reset gyroscope balance</li>
    </ul>`
  );
});

chambersBtn.addEventListener("click", () => {
  showModal(
    "Forge Chambers",
    `<div class="chamber-list">
      <div class="chamber-item"><strong>I. Obsidian Crucible</strong> — Calibration chamber (Active)</div>
      <div class="chamber-item"><strong>II. Brass Pendulum</strong> — Coming soon</div>
      <div class="chamber-item"><strong>III. Ember Core</strong> — Coming soon</div>
    </div>`
  );
});

settingsBtn.addEventListener("click", () => {
  showModal(
    "Settings",
    `<div class="setting-row">
      <span>Rotor Speed</span>
      <select id="rotorSpeedSelect">
        <option value="3.5" ${game.rotorSpeed === 3.5 ? "selected" : ""}>Slow</option>
        <option value="5.2" ${game.rotorSpeed === 5.2 ? "selected" : ""}>Standard</option>
        <option value="8.0" ${game.rotorSpeed === 8.0 ? "selected" : ""}>High</option>
      </select>
    </div>`
  );

  const select = document.getElementById("rotorSpeedSelect");
  select.addEventListener("change", () => {
    game.rotorSpeed = Number(select.value);
  });
});

exitBtn.addEventListener("click", () => {
  showModal(
    "Exit Gyroforge",
    `<p>Thank you for visiting the forge. You may close this browser tab whenever you are ready, or click <strong>Close</strong> to return to the menu.</p>`
  );
});

// Game screen buttons
toggleSpinBtn.addEventListener("click", () => {
  const isPaused = game.togglePause();
  toggleSpinBtn.textContent = isPaused ? "Resume" : "Pause";
});

resetBtn.addEventListener("click", () => {
  game.reset();
});

window.addEventListener("keydown", (event) => {
  if (!inGame) return;
  if (event.code === "KeyR") {
    game.reset();
  }
  if (event.code === "Space") {
    event.preventDefault();
    const isPaused = game.togglePause();
    toggleSpinBtn.textContent = isPaused ? "Resume" : "Pause";
  }
});

// Main loop
let lastTime = performance.now();

function loop(now) {
  const dt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;

  if (inGame) {
    game.update(dt, input.getTiltInput());
    game.draw();
  }

  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
