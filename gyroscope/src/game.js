/**
 * game.js
 * Core 2D Gyroscope simulation and canvas rendering system.
 */
export class GyroscopeGame {
  constructor(canvas, hudElements) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.hud = hudElements;

    this.paused = false;
    this.reset();
  }

  reset() {
    // Tilt angles in degrees (-45 to 45)
    this.tiltX = 0;
    this.tiltY = 0;

    // Angular velocity for smooth inertia
    this.velX = 0;
    this.velY = 0;

    // Rotor spin angle (radians) and speed
    this.rotorAngle = 0;
    this.rotorSpeed = 5.5;

    // Subtle outer ring drift
    this.outerAngle = 0;
  }

  togglePause() {
    this.paused = !this.paused;
    return this.paused;
  }

  /**
   * Updates game state.
   * @param {number} dt - Delta time in seconds.
   * @param {{x: number, y: number}} input - Tilt input vector.
   */
  update(dt, input) {
    if (this.paused) return;

    const torque = 95;
    const damping = 3.2;
    const springBack = 1.8;
    const maxTilt = 45;

    // Apply player input torque and gentle self-stabilizing spring
    this.velX += (input.x * torque - this.tiltX * springBack) * dt;
    this.velY += (input.y * torque - this.tiltY * springBack) * dt;

    // Apply angular damping
    const dampFactor = Math.exp(-damping * dt);
    this.velX *= dampFactor;
    this.velY *= dampFactor;

    // Integrate tilt angles
    this.tiltX = Math.max(-maxTilt, Math.min(maxTilt, this.tiltX + this.velX * dt));
    this.tiltY = Math.max(-maxTilt, Math.min(maxTilt, this.tiltY + this.velY * dt));

    // Advance rotor and outer gimbal rotation
    this.rotorAngle += this.rotorSpeed * dt;
    this.outerAngle += 0.35 * dt;

    this.updateHUD();
  }

  updateHUD() {
    const tiltMag = Math.hypot(this.tiltX, this.tiltY);
    const stability = Math.max(0, Math.round(100 - (tiltMag / 45) * 100));

    this.hud.tiltX.textContent = `${this.tiltX.toFixed(1)}°`;
    this.hud.tiltY.textContent = `${this.tiltY.toFixed(1)}°`;
    this.hud.stability.textContent = `${stability}%`;
  }

  /**
   * Renders the full 2D gyroscope scene onto the canvas.
   */
  draw() {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const cx = w / 2;
    const cy = h / 2;

    // 1. Background
    const bg = ctx.createRadialGradient(cx, cy, 40, cx, cy, Math.max(w, h) * 0.65);
    bg.addColorStop(0, "#132042");
    bg.addColorStop(1, "#070b16");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // 2. Subtle calibration grid & rings
    ctx.save();
    ctx.strokeStyle = "rgba(125, 211, 252, 0.1)";
    ctx.lineWidth = 1;

    for (const r of [80, 140, 200, 250]) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.beginPath();
    ctx.moveTo(cx - 260, cy);
    ctx.lineTo(cx + 260, cy);
    ctx.moveTo(cx, cy - 260);
    ctx.lineTo(cx, cy + 260);
    ctx.stroke();
    ctx.restore();

    // Calculate visual 2D tilt squash factors (pure 2D math)
    const offsetX = this.tiltX * 1.4;
    const offsetY = this.tiltY * 1.4;
    const scaleX = Math.max(0.45, Math.cos((this.tiltX * Math.PI) / 180));
    const scaleY = Math.max(0.45, Math.cos((this.tiltY * Math.PI) / 180));

    // 3. Outer Gimbal Ring
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(this.outerAngle * 0.25);
    ctx.strokeStyle = "#334e80";
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(0, 0, 195, 0, Math.PI * 2);
    ctx.stroke();

    // Outer degree ticks
    ctx.strokeStyle = "rgba(56, 189, 248, 0.55)";
    ctx.lineWidth = 2;
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 182, Math.sin(a) * 182);
      ctx.lineTo(Math.cos(a) * 208, Math.sin(a) * 208);
      ctx.stroke();
    }
    ctx.restore();

    // 4. Middle Gimbal Ring (responds to tilt)
    ctx.save();
    ctx.translate(cx + offsetX * 0.4, cy + offsetY * 0.4);
    ctx.scale(scaleX, 1);
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(0, 0, 145, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // 5. Inner Gimbal Ring (orthogonal tilt)
    ctx.save();
    ctx.translate(cx + offsetX * 0.75, cy + offsetY * 0.75);
    ctx.scale(1, scaleY);
    ctx.strokeStyle = "#818cf8";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(0, 0, 98, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // 6. Spinning Rotor Blades
    ctx.save();
    ctx.translate(cx + offsetX, cy + offsetY);
    ctx.rotate(this.rotorAngle);

    for (let i = 0; i < 3; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI * 2) / 3);
      ctx.fillStyle = "rgba(56, 189, 248, 0.85)";
      ctx.beginPath();
      ctx.roundRect(-8, -68, 16, 54, 8);
      ctx.fill();
      ctx.restore();
    }

    // Center hub
    ctx.fillStyle = "#e0f2fe";
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#0ea5e9";
    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 7. Pause banner
    if (this.paused) {
      ctx.save();
      ctx.fillStyle = "rgba(7, 11, 22, 0.65)";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#e6eeff";
      ctx.font = "600 28px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("PAUSED", cx, cy);
      ctx.restore();
    }
  }
}
