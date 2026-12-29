/**
 * game.js
 * Core 2D Gyroscope simulation and steampunk forge rendering system.
 */
import { Player } from "./player.js";
import { MechanicalGyroscope } from "./gyroscope.js";
import { createChamberPlatforms, updatePlatforms, drawPlatforms } from "./platforms.js";
import {
  createAetherNodes,
  updateAetherNodes,
  getAetherProgress,
  drawAetherNodes,
} from "./aether.js";
import {
  createRingCollectibles,
  updateRingCollectibles,
  getRingProgress,
  drawRingCollectibles,
} from "./rings.js";
import { createConveyor, updateConveyor, drawConveyor } from "./conveyor.js";
import { createHazards, updateHazards, drawHazards } from "./hazards.js";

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

    this.chamberId = "crucible";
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

    this.platforms = createChamberPlatforms();
    this.aetherNodes = createAetherNodes();
    this.ringCollectibles = createRingCollectibles();
    this.conveyor = createConveyor();
    this.hazards = createHazards();

    // Main mechanical gyroscope positioned inside the chamber
    this.gyroscope = new MechanicalGyroscope(canvas.width / 2, canvas.height / 2 - 22);

    // Main playable Clockwork Automaton character
    this.player = new Player(canvas.width / 2 - 15, this.bounds.floorY - 44);

    this.reset();
  }

  setChamber(chamberId) {
    this.chamberId = chamberId;
    this.reset();
  }

  _buildChamberPlatforms() {
    if (this.chamberId === "crucible") {
      // Chamber 1: "The Awakening" — wide, forgiving, stable brass platforms
      return [
        { x: 52, y: 424, w: 200, h: 16, state: "stable", timer: 0, active: true },
        { x: 300, y: 368, w: 200, h: 16, state: "stable", timer: 0, active: true },
        { x: 548, y: 424, w: 200, h: 16, state: "stable", timer: 0, active: true },
      ];
    }
    if (this.chamberId === "unstable") {
      // Chamber 4: "The Unstable Forge" — mostly unstable platforms with a stable center anchor
      return [
        { x: 64, y: 422, w: 145, h: 16, state: "unstable", timer: 0, active: true },
        { x: 256, y: 368, w: 130, h: 16, state: "stable", timer: 0, active: true },
        { x: 432, y: 318, w: 140, h: 16, state: "unstable", timer: 0, active: true },
        { x: 608, y: 382, w: 130, h: 16, state: "unstable", timer: 0, active: true },
      ];
    }
    return createChamberPlatforms();
  }

  reset() {
    this.tiltX = 0;
    this.tiltY = 0;
    this.velX = 0;
    this.velY = 0;
    this.rotorAngle = 0;
    this.rotorSpeed = 5.2;
    this.outerAngle = 0;
    this.stuckTimer = 0;
    this.lastProgressKey = "";
    if (this.gyroscope) {
      this.gyroscope.reset();
      this.gyroscope.rotorSpeed = this.rotorSpeed;
    }
    // Reset platforms and chamber objects
    if (this.platforms) {
      this.platforms = this._buildChamberPlatforms();
      this.aetherNodes = createAetherNodes();
      // Chamber 5: "The Grand Gyro" uses 5 Aether nodes
      if (this.chamberId === "grand") {
        this.aetherNodes.push({ x: 400, y: 215, radius: 14, activated: false, pulse: 0.7, burst: 0 });
      }
      this.ringCollectibles = createRingCollectibles();
      this.conveyor = createConveyor();
      this.hazards = createHazards();
      // Chamber 4 uses reduced, well-telegraphed obstacles (1 gear + 1 piston)
      if (this.chamberId === "unstable") {
        this.hazards.gears = [this.hazards.gears[0]];
      }
      // Chamber 5 uses both moving gears and two slow, well-telegraphed pistons
      if (this.chamberId === "grand") {
        this.hazards.pistons = [
          { x: 226, w: 36, topY: 10, maxExtend: 155, extend: 0, phase: "idle", timer: 0 },
          { x: 538, w: 36, topY: 10, maxExtend: 155, extend: 0, phase: "idle", timer: 1.8 },
        ];
      }
    }
    if (this.player) this.player.reset();
  }

  togglePause() {
    this.paused = !this.paused;
    return this.paused;
  }

  /**
   * Returns true when all sequential objectives for the active chamber are complete.
   */
  isChamberComplete() {
    if (!this.aetherNodes || !this.ringCollectibles || !this.gyroscope) return false;
    const aetherProgress = getAetherProgress(this.aetherNodes);
    const aetherDone = aetherProgress.remaining === 0;
    const ringProgress = getRingProgress(this.ringCollectibles);
    const ringsDone = ringProgress.totalCollected === ringProgress.total;
    const aligned = this.gyroscope.getAlignment().aligned;

    if (this.chamberId === "crucible") {
      return aetherDone && ringsDone && aligned;
    }
    if (this.chamberId === "pendulum" || this.chamberId === "grand") {
      return aetherProgress.activated >= 1 && aligned && aetherDone;
    }
    // Chamber 3 (ember) & Chamber 4 (unstable)
    return aligned && aetherDone;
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

    // Update independent mechanical gyroscope rings (Q/E outer, Z/C inner)
    this.gyroscope.rotorSpeed = this.rotorSpeed;
    this.gyroscope.update(dt, { outerDir: outerInput, innerDir: innerInput });

    // Calculate gyroscope stability (0-100) with a bonus when rings are aligned
    const tiltMag = Math.hypot(this.tiltX, this.tiltY);
    const alignment = this.gyroscope.getAlignment();
    this.stability = Math.max(
      0,
      Math.min(100, Math.round(100 - (tiltMag / 45) * 100 + (alignment.aligned ? 10 : 0)))
    );

    // Subtle oscillating forge wind influence (stronger in Chamber 3: Turbulent Winds)
    const windStrength = this.chamberId === "ember" ? 130 : 85;
    const windBase = Math.sin(this.time * (this.chamberId === "ember" ? 0.95 : 0.7)) * windStrength;
    this.windForce = alignment.aligned ? windBase * 0.45 : windBase;

    // Update playable character against active platforms + conveyor belt
    const activePlatforms = [...this.platforms.filter((p) => p.active), this.conveyor];
    const moveX =
      (keys.has("KeyD") || keys.has("ArrowRight") ? 1 : 0) -
      (keys.has("KeyA") || keys.has("ArrowLeft") ? 1 : 0);
    const jump = keys.has("KeyW") || keys.has("ArrowUp") || keys.has("Space");
    this.player.update(dt, { moveX, jump, windForce: this.windForce }, activePlatforms, this.bounds);

    // Unstable platforms react faster when overall gyroscope stability drops
    const stabilityDt = this.stability < 60 ? dt * 1.4 : dt;
    updatePlatforms(this.platforms, this.player, stabilityDt);
    updateAetherNodes(this.aetherNodes, this.player, dt);
    updateRingCollectibles(this.ringCollectibles, this.player, dt);
    updateConveyor(this.conveyor, this.player, getAetherProgress(this.aetherNodes).activated, dt);
    if (this.chamberId !== "crucible") {
      updateHazards(this.hazards, this.player, dt);
    }

    // Track 7-second stuck hint timer (resets on any objective progress)
    const apNow = getAetherProgress(this.aetherNodes);
    const rpNow = getRingProgress(this.ringCollectibles);
    const alignedNow = this.gyroscope.getAlignment().aligned;
    const progressKey = `${apNow.activated}-${rpNow.totalCollected}-${alignedNow ? 1 : 0}`;
    if (progressKey !== this.lastProgressKey) {
      this.lastProgressKey = progressKey;
      this.stuckTimer = 0;
    } else if (!this.isChamberComplete()) {
      this.stuckTimer += dt;
    }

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
    const stability = this.stability ?? 100;
    const ap = this.aetherNodes ? getAetherProgress(this.aetherNodes) : { activated: 0, total: 4 };
    const rp = this.ringCollectibles
      ? getRingProgress(this.ringCollectibles)
      : { outerCollected: 0, outerTotal: 2, innerCollected: 0, innerTotal: 2 };
    const aligned = this.gyroscope ? this.gyroscope.getAlignment().aligned : false;
    const diffDeg = this.gyroscope ? this.gyroscope.getAlignment().diffDeg : 0;

    // 1. Stability
    if (this.hud.stability) {
      this.hud.stability.textContent = `${stability}%`;
    }

    // 2. Alignment
    if (this.hud.alignment) {
      this.hud.alignment.textContent = aligned ? "ALIGNED" : `OFF ${diffDeg.toFixed(0)}°`;
      this.hud.alignment.style.color = aligned ? "#f3d27a" : "#ff9d42";
    }

    // 3. Aether Node Counter
    if (this.hud.aether) {
      this.hud.aether.textContent = `${ap.activated}/${ap.total}`;
      this.hud.aether.style.color = ap.activated === ap.total ? "#f3d27a" : "#7dd3fc";
    }

    // 4. Outer Ring Progress
    if (this.hud.outerRing) {
      this.hud.outerRing.textContent = `${rp.outerCollected}/${rp.outerTotal}`;
      this.hud.outerRing.style.color =
        rp.outerCollected === rp.outerTotal ? "#f3d27a" : "#efe3c6";
    }

    // 5. Inner Ring Progress
    if (this.hud.innerRing) {
      this.hud.innerRing.textContent = `${rp.innerCollected}/${rp.innerTotal}`;
      this.hud.innerRing.style.color =
        rp.innerCollected === rp.innerTotal ? "#f3d27a" : "#efe3c6";
    }

    // 6. Player Score (Aether × 100 + Rings × 50 + Alignment bonus)
    if (this.hud.score) {
      const score = ap.activated * 100 + (rp.outerCollected + rp.innerCollected) * 50 + (aligned ? 50 : 0);
      this.hud.score.textContent = `${score}`;
    }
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

    // 5. Main Mechanical Gyroscope (outer brass ring, inner dark-metal/copper ring, stroboscope core)
    this.gyroscope.draw(ctx, this.tiltX, this.tiltY);

    // 8b. Solid Forge Floor & Metallic Mechanical Platforms
    ctx.save();
    ctx.fillStyle = "#181a22";
    ctx.fillRect(0, this.bounds.floorY, w, h - this.bounds.floorY);
    ctx.fillStyle = THEME.brassMid;
    ctx.fillRect(0, this.bounds.floorY, w, 4);
    ctx.restore();

    drawPlatforms(ctx, this.platforms);
    drawConveyor(ctx, this.conveyor);
    drawAetherNodes(ctx, this.aetherNodes);
    drawRingCollectibles(ctx, this.ringCollectibles);
    if (this.chamberId !== "crucible") {
      drawHazards(ctx, this.hazards);
    }

    // Chamber 1-5: sequential objective banners
    if (
      this.chamberId === "crucible" ||
      this.chamberId === "pendulum" ||
      this.chamberId === "ember" ||
      this.chamberId === "unstable" ||
      this.chamberId === "grand"
    ) {
      const aetherProgress = getAetherProgress(this.aetherNodes);
      const aetherDone = aetherProgress.remaining === 0;
      const ringsDone =
        getRingProgress(this.ringCollectibles).totalCollected ===
        getRingProgress(this.ringCollectibles).total;
      const aligned = this.gyroscope.getAlignment().aligned;

      let stepText = "";
      let stepColor = "#7dd3fc";

      if (this.chamberId === "crucible") {
        stepText = "STEP 1/3: Jump to activate all 4 Aether Nodes";
        if (aetherDone && !ringsDone) {
          stepText = "STEP 2/3: Collect all Outer & Inner Rings";
          stepColor = "#ff9d42";
        } else if (aetherDone && ringsDone && !aligned) {
          stepText = "STEP 3/3: Align Outer (Q/E) & Inner (Z/C) Rings";
          stepColor = "#f3d27a";
        } else if (aetherDone && ringsDone && aligned) {
          stepText = "CHAMBER 1 COMPLETE — The Awakening!";
          stepColor = "#f3d27a";
        }
      } else if (this.chamberId === "pendulum") {
        const reversedOnce = aetherProgress.activated >= 1;
        stepText = "STEP 1/3: Activate an Aether Node to Reverse Conveyor";
        stepColor = "#ff9d42";
        if (reversedOnce && !aligned) {
          stepText = "STEP 2/3: Align Outer (Q/E) & Inner (Z/C) Rings";
          stepColor = "#f3d27a";
        } else if (reversedOnce && aligned && !aetherDone) {
          stepText = "STEP 3/3: Activate all remaining Aether Nodes";
          stepColor = "#7dd3fc";
        } else if (reversedOnce && aligned && aetherDone) {
          stepText = "CHAMBER 2 COMPLETE — Reversed Chamber!";
          stepColor = "#f3d27a";
        }
      } else if (this.chamberId === "ember") {
        const windDirLabel = (this.windForce || 0) >= 0 ? "WIND ►" : "◄ WIND";
        stepText = `STEP 1/2 (${windDirLabel}): Align Rings (Q/E & Z/C)`;
        stepColor = "#7dd3fc";
        if (aligned && !aetherDone) {
          stepText = `STEP 2/2 (${windDirLabel}): Activate all 4 Aether Nodes`;
          stepColor = "#f3d27a";
        } else if (aetherDone && aligned) {
          stepText = "CHAMBER 3 COMPLETE — Turbulent Winds!";
          stepColor = "#f3d27a";
        }
      } else if (this.chamberId === "unstable") {
        stepText = "STEP 1/2: Align Rings (Q/E & Z/C) to stabilize forge";
        stepColor = "#ff9d42";
        if (aligned && !aetherDone) {
          stepText = "STEP 2/2: Activate all 4 Aether Nodes";
          stepColor = "#7dd3fc";
        } else if (aetherDone && aligned) {
          stepText = "CHAMBER 4 COMPLETE — The Unstable Forge!";
          stepColor = "#f3d27a";
        }
      } else {
        const reversedOnce = aetherProgress.activated >= 1;
        stepText = "STEP 1/3: Activate an Aether Node to Reverse Conveyor";
        stepColor = "#ff9d42";
        if (reversedOnce && !aligned) {
          stepText = "STEP 2/3: Align Outer (Q/E) & Inner (Z/C) Rings";
          stepColor = "#f3d27a";
        } else if (reversedOnce && aligned && !aetherDone) {
          stepText = `STEP 3/3: Activate all 5 Aether Nodes (${aetherProgress.activated}/5)`;
          stepColor = "#7dd3fc";
        } else if (reversedOnce && aligned && aetherDone) {
          stepText = "GRAND GYRO COMPLETE — Master of the Forge!";
          stepColor = "#f3d27a";
        }
      }

      ctx.save();
      ctx.fillStyle = "rgba(7, 8, 11, 0.78)";
      ctx.strokeStyle = "rgba(156, 111, 38, 0.65)";
      ctx.lineWidth = 1.5;
      const showHint = this.stuckTimer >= 7 && !this.isChamberComplete();
      const boxH = showHint ? 52 : 34;
      ctx.beginPath();
      ctx.roundRect(cx - 230, 12, 460, boxH, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = stepColor;
      ctx.font = "700 13px ui-monospace, SFMono-Regular, Consolas, monospace";
      ctx.textAlign = "center";
      ctx.fillText(stepText, cx, 33);

      // Subtle 7-second stuck hint with Q/E and Z/C direction cues
      if (showHint) {
        ctx.fillStyle = "#f3d27a";
        ctx.font = "600 11px ui-monospace, SFMono-Regular, Consolas, monospace";
        ctx.fillText(
          aligned
            ? "HINT: Follow the blue arrow to the nearest Aether Node."
            : "HINT: Outer Ring [Q ◄ / E ►] · Inner Ring [Z ◄ / C ►] to align.",
          cx,
          52
        );
      }
      ctx.restore();
    }

    // 8c. Main Playable Clockwork Automaton
    this.player.draw(ctx);

    // 8d. Guide arrow pointing to the nearest unactivated Aether node
    const unattuned = this.aetherNodes.filter((n) => !n.activated);
    if (unattuned.length > 0) {
      const px = this.player.x + this.player.width / 2;
      const py = this.player.y + this.player.height / 2;
      let nearest = unattuned[0];
      let bestDist = Math.hypot(nearest.x - px, nearest.y - py);
      for (const n of unattuned) {
        const d = Math.hypot(n.x - px, n.y - py);
        if (d < bestDist) {
          bestDist = d;
          nearest = n;
        }
      }
      if (bestDist > 42) {
        const angle = Math.atan2(nearest.y - py, nearest.x - px);
        const ax = px + Math.cos(angle) * 34;
        const ay = py + Math.sin(angle) * 34;
        ctx.save();
        ctx.translate(ax, ay);
        ctx.rotate(angle);
        ctx.fillStyle = "#7dd3fc";
        ctx.strokeStyle = "#0b1020";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(8, 0);
        ctx.lineTo(-5, -5);
        ctx.lineTo(-2, 0);
        ctx.lineTo(-5, 5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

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
