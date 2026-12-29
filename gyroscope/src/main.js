/**
 * main.js
 * Entry point: initializes the canvas, input handler, game system, and main loop.
 */
import { GyroscopeGame } from "./game.js";
import { InputHandler } from "./input.js";

const canvas = document.getElementById("gameCanvas");
const hudElements = {
  tiltX: document.getElementById("tiltX"),
  tiltY: document.getElementById("tiltY"),
  stability: document.getElementById("stability"),
};

const toggleSpinBtn = document.getElementById("toggleSpinBtn");
const resetBtn = document.getElementById("resetBtn");

const input = new InputHandler(canvas);
const game = new GyroscopeGame(canvas, hudElements);

toggleSpinBtn.addEventListener("click", () => {
  const isPaused = game.togglePause();
  toggleSpinBtn.textContent = isPaused ? "Resume" : "Pause";
});

resetBtn.addEventListener("click", () => {
  game.reset();
});

window.addEventListener("keydown", (event) => {
  if (event.code === "KeyR") {
    game.reset();
  }
  if (event.code === "Space") {
    event.preventDefault();
    const isPaused = game.togglePause();
    toggleSpinBtn.textContent = isPaused ? "Resume" : "Pause";
  }
});

let lastTime = performance.now();

function loop(now) {
  const dt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;

  game.update(dt, input.getTiltInput());
  game.draw();

  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
