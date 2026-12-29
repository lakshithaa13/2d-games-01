/**
 * game.js
 * Core 2D Gyroscope simulation and steampunk forge rendering system.
 */
import { Player } from "./player.js";

const THEME = {
  obsidianDeep: "#07080b",
  obsidian: "#101218",
  gunmetal: "#23262f",
  brassDark: "#4f3512",
  brassMid: "#9c6f26",
  brassBright: "#d4a843",
  brassHighlight: "#f3d27a",
  copper: "#b55d2b",
  ember: "#ff6b2b",
  emberSoft: "rgba(255, 107, 43, 0.22)",
  textMain: "#efe3c6",
};

export class GyroscopeGame {
  constructor(canvas, hudElements) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.hud = hudElements;

    this.paused = false;
    this.time = 0;

    // Pre-generate background metallic texture & ambient forge embers
    this.backdropCanvas = this._createForgeBackdrop(canvas.width, canvas.height);
    this.embers = this._createEmbers(26, canvas.width, canvas.height);

    // Decorative background clockwork gears
    this.gears = [
      { x: 92, y: 105, radius: 74, teeth: 14, speed: 0.18, alpha: 0.32, dir: 1 },
      { x: 178, y: 190, radius: 42, teeth: 10, speed: 0.31, alpha: 0.26, dir: -1 },
      { x: 716, y: 458, radius: 86, teeth: 16, speed: 0.15, alpha: 0.3, dir: -1 },
      { x: 618, y: 392, radius: 46, teeth: 10, speed: 0.28, alpha: 0.24, dir: 1 },
      { x: 702, y: 98, radius: 52, teeth: 12, speed: 0.22, alpha: 0.22, dir: 1 },
      { x: 98, y: 462, radius: 58, teeth: 12, speed: 0.2, alpha: 0.24, dir: -1 },
    ];

    // Forge floor and elevated brass platforms
    this.bounds = {
      width: canvas.width,
      height: canvas.height,
      floorY: canvas.height - 46,
      padX: 34,
    };

    this.platforms = [
      { x: 110, y: 405, w: 150, h: 16 },
      { x: 325, y: 345, w: 150, h: 16 },
      { x: 540, y: 405, w: 150, h: 16 },
    ];

    // Main playable Clockwork Automaton character
    this.player = new Player(canvas.width / 2 - 15, this.bounds.floorY - 44);

    this.reset();
  }

  reset() {
    this.tiltX = 0;
    this.tiltY = 0;
    this.velX = 0;
    this.velY = 0;
    this.rotorAngle = 0;
    this.rotorSpeed = 5.2;
    this.outerAngle = 0;
    if (this.player) this.player.reset();
  }

  togglePause() {
    this.paused = !this.paused;
    return this.paused;
  }

  /**
   * Builds a cached offscreen obsidian metal plate with subtle brushed grain
   * so rendering stays fast and crisp every frame.
   */
  _createForgeBackdrop(w, h) {
    const off = document.createElement("canvas");
    off.width = w;
    off.height = h;
    const octx = off.getContext("2d");

    // Base radial obsidian gradient
    const bg = octx.createRadialGradient(w / 2, h / 2, 40, w / 2, h / 2, Math.max(w, h) * 0.65);
    bg.addColorStop(0, "#1c1a1c");
    bg.addColorStop(0.5, "#101218");
    bg.addColorStop(1, "#06070a");
    octx.fillStyle = bg;
    octx.fillRect(0, 0, w, h);

    // Subtle warm forge glow from beneath
    const furnace = octx.createRadialGradient(w / 2, h * 0.92, 10, w / 2, h * 0.92, 340);
    furnace.addColorStop(0, "rgba(224, 100, 36, 0.22)");
    furnace.addColorStop(0.45, "rgba(156, 75, 24, 0.08)");
    furnace.addColorStop(1, "rgba(0, 0, 0, 0)");
    octx.fillStyle = furnace;
    octx.fillRect(0, 0, w, h);

    // Fine brushed metal horizontal lines
    octx.fillStyle = "rgba(255, 232, 190, 0.015)";
    for (let y = 0; y < h; y += 3) {
      if ((y * 7) % 11 < 4) {
        octx.fillRect(0, y, w, 1);
      }
    }

    // Subtle dark metal rivets along the four corners of the chamber
    const margin = 22;
    const corners = [
      [margin, margin],
      [w - margin, margin],
      [margin, h - margin],
      [w - margin, h - margin],
    ];
    for (const [rx, ry] of corners) {
      octx.fillStyle = "#3a2810";
      octx.beginPath();
      octx.arc(rx, ry, 6, 0, Math.PI * 2);
      octx.fill();

      octx.fillStyle = "#9c6f26";
      octx.beginPath();
      octx.arc(rx - 1, ry - 1, 3.2, 0, Math.PI * 2);
      octx.fill();
    }

    return off;
  }

  _createEmbers(count, w, h) {
    const list = [];
    for (let i = 0; i < count; i++) {
      list.push({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 1 + Math.random() * 2.1,
        speed: 10 + Math.random() * 22,
        drift: (Math.random() - 0.5) * 14,
        alpha: 0.25 + Math.random() * 0.55,
      });
    }
    return list;
  }

  /**
   * Updates game physics, player movement/collisions, and ambient forge effects.
   */
  update(dt, input, keys = new Set()) {
    if (this.paused) return;

    this.time += dt;

    // Optional Q/E and Z/C ring rotation input
    const outerInput = (keys.has("KeyE") ? 1 : 0) - (keys.has("KeyQ") ? 1 : 0);
    const innerInput = (keys.has("KeyC") ? 1 : 0) - (keys.has("KeyZ") ? 1 : 0);

    const torque = 95;
    const damping = 3.2;
    const springBack = 1.8;
    const maxTilt = 45;

    this.velX += ((input.x + innerInput * 0.8) * torque - this.tiltX * springBack) * dt;
    this.velY += (input.y * torque - this.tiltY * springBack) * dt;

    const dampFactor = Math.exp(-damping * dt);
    this.velX *= dampFactor;
    this.velY *= dampFactor;

    this.tiltX = Math.max(-maxTilt, Math.min(maxTilt, this.tiltX + this.velX * dt));
    this.tiltY = Math.max(-maxTilt, Math.min(maxTilt, this.tiltY + this.velY * dt));

    this.rotorAngle += (this.rotorSpeed + innerInput * 3.5) * dt;
    this.outerAngle += (0.25 + outerInput * 1.4) * dt;

    // Update playable character
    const moveX =
      (keys.has("KeyD") || keys.has("ArrowRight") ? 1 : 0) -
      (keys.has("KeyA") || keys.has("ArrowLeft") ? 1 : 0);
    const jump = keys.has("KeyW") || keys.has("ArrowUp") || keys.has("Space");
    this.player.update(dt, { moveX, jump }, this.platforms, this.bounds);

    // Drift forge embers gently upward
    for (const ember of this.embers) {
      ember.y -= ember.speed * dt;
      ember.x += Math.sin(this.time * 1.4 + ember.r * 5) * 6 * dt + ember.drift * 0.1 * dt;
      if (ember.y < -8) {
        ember.y = this.canvas.height + 8;
        ember.x = Math.random() * this.canvas.width;
      }
    }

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
   * Draws a 2D clockwork gear centered at (x, y).
   */
  _drawGear(ctx, x, y, radius, teeth, angle, alpha) {
    const outerR = radius + 9;
    const innerR = radius - 3;
    const step = (Math.PI * 2) / teeth;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.globalAlpha = alpha;

    // Gear silhouette
    ctx.beginPath();
    for (let i = 0; i < teeth; i++) {
      const a0 = i * step;
      const a1 = a0 + step * 0.22;
      const a2 = a0 + step * 0.45;
      const a3 = a0 + step * 0.7;

      if (i === 0) {
        ctx.moveTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
      } else {
        ctx.lineTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
      }
      ctx.lineTo(Math.cos(a1) * outerR, Math.sin(a1) * outerR);
      ctx.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
      ctx.lineTo(Math.cos(a3) * innerR, Math.sin(a3) * innerR);
    }
    ctx.closePath();

    const grad = ctx.createLinearGradient(-outerR, -outerR, outerR, outerR);
    grad.addColorStop(0, THEME.brassHighlight);
    grad.addColorStop(0.5, THEME.brassMid);
    grad.addColorStop(1, THEME.brassDark);
    ctx.fillStyle = grad;
    ctx.fill();

    // Inner cutout
    ctx.fillStyle = THEME.obsidian;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.56, 0, Math.PI * 2);
    ctx.fill();

    // Spokes
    ctx.strokeStyle = THEME.brassMid;
    ctx.lineWidth = Math.max(4, radius * 0.12);
    for (let s = 0; s < 4; s++) {
      const sa = (s * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(sa) * radius * 0.2, Math.sin(sa) * radius * 0.2);
      ctx.lineTo(Math.cos(sa) * radius * 0.62, Math.sin(sa) * radius * 0.62);
      ctx.stroke();
    }

    // Center hub
    ctx.fillStyle = THEME.brassBright;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.18, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  /**
   * Renders the full steampunk obsidian & brass 2D gyroscope scene.
   */
  draw() {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const cx = w / 2;
    const cy = h / 2;

    // 1. Cached brushed obsidian forge backdrop
    ctx.drawImage(this.backdropCanvas, 0, 0);

    // 2. Background clockwork gears
    for (const g of this.gears) {
      this._drawGear(ctx, g.x, g.y, g.radius, g.teeth, this.time * g.speed * g.dir, g.alpha);
    }

    // 3. Ambient glowing forge embers
    for (const e of this.embers) {
      ctx.fillStyle = `rgba(255, 138, 61, ${e.alpha})`;
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4. Subtle brass calibration rings & crosshairs
    ctx.save();
    ctx.strokeStyle = "rgba(212, 168, 67, 0.12)";
    ctx.lineWidth = 1;
    for (const r of [90, 150, 210, 252]) {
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

    // Calculate 2D tilt squash factors
    const offsetX = this.tiltX * 1.4;
    const offsetY = this.tiltY * 1.4;
    const scaleX = Math.max(0.45, Math.cos((this.tiltX * Math.PI) / 180));
    const scaleY = Math.max(0.45, Math.cos((this.tiltY * Math.PI) / 180));

    // Shared metallic brass gradient
    const brassGrad = ctx.createLinearGradient(cx - 200, cy - 200, cx + 200, cy + 200);
    brassGrad.addColorStop(0, THEME.brassHighlight);
    brassGrad.addColorStop(0.35, THEME.brassBright);
    brassGrad.addColorStop(0.7, THEME.brassMid);
    brassGrad.addColorStop(1, THEME.brassDark);

    // 5. Outer Forge Gimbal Ring
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(this.outerAngle * 0.25);

    // Dark recessed shadow ring
    ctx.strokeStyle = "rgba(0, 0, 0, 0.65)";
    ctx.lineWidth = 20;
    ctx.beginPath();
    ctx.arc(0, 0, 195, 0, Math.PI * 2);
    ctx.stroke();

    // Main brass ring
    ctx.strokeStyle = brassGrad;
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.arc(0, 0, 195, 0, Math.PI * 2);
    ctx.stroke();

    // Engraved degree ticks & rivets
    for (let i = 0; i < 24; i++) {
      const a = (i * Math.PI) / 12;
      const major = i % 2 === 0;
      ctx.strokeStyle = major ? "rgba(243, 210, 122, 0.72)" : "rgba(156, 111, 38, 0.45)";
      ctx.lineWidth = major ? 2 : 1;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (major ? 180 : 185), Math.sin(a) * (major ? 180 : 185));
      ctx.lineTo(Math.cos(a) * (major ? 210 : 205), Math.sin(a) * (major ? 210 : 205));
      ctx.stroke();
    }
    ctx.restore();

    // 6. Middle Brass Gimbal Ring
    ctx.save();
    ctx.translate(cx + offsetX * 0.4, cy + offsetY * 0.4);
    ctx.scale(scaleX, 1);
    ctx.strokeStyle = THEME.brassBright;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(0, 0, 145, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // 7. Inner Copper Gimbal Ring
    ctx.save();
    ctx.translate(cx + offsetX * 0.75, cy + offsetY * 0.75);
    ctx.scale(1, scaleY);
    ctx.strokeStyle = THEME.copper;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(0, 0, 98, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // 8. Spinning Clockwork Rotor & Molten Core
    ctx.save();
    ctx.translate(cx + offsetX, cy + offsetY);

    // Soft ember aura behind the core
    const coreGlow = ctx.createRadialGradient(0, 0, 6, 0, 0, 72);
    coreGlow.addColorStop(0, "rgba(255, 130, 50, 0.45)");
    coreGlow.addColorStop(1, "rgba(255, 107, 43, 0)");
    ctx.fillStyle = coreGlow;
    ctx.beginPath();
    ctx.arc(0, 0, 72, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(this.rotorAngle);

    // Three brass rotor blades
    for (let i = 0; i < 3; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI * 2) / 3);
      const bladeGrad = ctx.createLinearGradient(-8, -68, 8, -14);
      bladeGrad.addColorStop(0, THEME.brassHighlight);
      bladeGrad.addColorStop(0.55, THEME.brassBright);
      bladeGrad.addColorStop(1, THEME.brassDark);
      ctx.fillStyle = bladeGrad;
      ctx.strokeStyle = THEME.brassDark;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(-8, -68, 16, 54, 7);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Brass center housing
    ctx.fillStyle = THEME.brassHighlight;
    ctx.strokeStyle = THEME.brassDark;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 21, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Glowing molten forge core
    ctx.fillStyle = THEME.ember;
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#ffe0a3";
    ctx.beginPath();
    ctx.arc(-2, -2, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    // 8b. Solid Forge Floor & Brass Platforms
    ctx.save();
    ctx.fillStyle = "#181a22";
    ctx.fillRect(0, this.bounds.floorY, w, h - this.bounds.floorY);
    ctx.fillStyle = THEME.brassMid;
    ctx.fillRect(0, this.bounds.floorY, w, 4);

    for (const p of this.platforms) {
      const pGrad = ctx.createLinearGradient(p.x, p.y, p.x, p.y + p.h);
      pGrad.addColorStop(0, THEME.brassHighlight);
      pGrad.addColorStop(0.35, THEME.brassMid);
      pGrad.addColorStop(1, THEME.brassDark);
      ctx.fillStyle = pGrad;
      ctx.strokeStyle = "#1b1307";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(p.x, p.y, p.w, p.h, 4);
      ctx.fill();
      ctx.stroke();

      // Platform rivets
      ctx.fillStyle = "#2b1d09";
      ctx.beginPath();
      ctx.arc(p.x + 10, p.y + p.h / 2, 2.2, 0, Math.PI * 2);
      ctx.arc(p.x + p.w - 10, p.y + p.h / 2, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 8c. Main Playable Clockwork Automaton
    this.player.draw(ctx);

    // 9. Pause overlay
    if (this.paused) {
      ctx.save();
      ctx.fillStyle = "rgba(7, 8, 11, 0.72)";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = THEME.brassHighlight;
      ctx.font = "700 30px Georgia, serif";
      ctx.textAlign = "center";
      ctx.fillText("FORGE PAUSED", cx, cy);
      ctx.restore();
    }
  }
}
