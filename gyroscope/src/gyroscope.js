/**
 * gyroscope.js
 * Dedicated 2D mechanical Gyroscope system with:
 * - Independent Outer Brass Ring (Q / E)
 * - Independent Inner Dark-Metal & Copper Ring (Z / C)
 * - Central Stroboscope / Molten Rotor Core
 */
export class MechanicalGyroscope {
  constructor(x, y) {
    this.cx = x;
    this.cy = y;
    this.outerRadius = 188;
    this.innerRadius = 126;
    this.reset();
  }

  reset() {
    this.outerAngle = 0;
    this.outerVel = 0;

    this.innerAngle = 0;
    this.innerVel = 0;

    this.rotorAngle = 0;
    this.rotorSpeed = 5.2;
    this.strobePhase = 0;
  }

  /**
   * Updates independent rotation of both rings and the central stroboscope rotor.
   * @param {number} dt - Delta time in seconds.
   * @param {object} ringInput - { outerDir (-1/0/1), innerDir (-1/0/1) }
   */
  update(dt, ringInput) {
    const accel = 4.6;
    const damping = 3.5;
    const maxSpeed = 3.4;
    const damp = Math.exp(-damping * dt);

    // Outer ring independent velocity & rotation
    if (ringInput.outerDir !== 0) {
      this.outerVel += ringInput.outerDir * accel * dt;
      this.outerVel = Math.max(-maxSpeed, Math.min(maxSpeed, this.outerVel));
    } else {
      this.outerVel *= damp;
    }
    this.outerAngle += (0.12 + this.outerVel) * dt;

    // Inner ring independent velocity & rotation
    if (ringInput.innerDir !== 0) {
      this.innerVel += ringInput.innerDir * (accel * 1.15) * dt;
      this.innerVel = Math.max(-maxSpeed * 1.2, Math.min(maxSpeed * 1.2, this.innerVel));
    } else {
      this.innerVel *= damp;
    }
    this.innerAngle += (-0.18 + this.innerVel) * dt;

    // Central stroboscope rotor
    this.rotorAngle += this.rotorSpeed * dt;
    this.strobePhase += dt * (4 + Math.abs(this.innerVel) * 2);

    // Track active rotation directions for visual feedback
    this.outerDir = ringInput.outerDir;
    this.innerDir = ringInput.innerDir;
  }

  /**
   * Computes shortest angular difference (in degrees) between outer and inner rings.
   * Returns { aligned, diffDeg }.
   */
  getAlignment() {
    const step = Math.PI / 2; // 4-way alignment markers
    let diff = (this.innerAngle - this.outerAngle) % step;
    if (diff < 0) diff += step;
    if (diff > step / 2) diff = step - diff;
    const diffDeg = (diff * 180) / Math.PI;
    return {
      aligned: diffDeg <= 12,
      diffDeg,
    };
  }

  /**
   * Draws subtle directional arc arrows around a ring when the player rotates it.
   */
  _drawDirectionIndicator(ctx, radius, dir, color) {
    if (dir === 0) return;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 3;
    ctx.lineCap = "round";

    for (let i = 0; i < 2; i++) {
      const base = i * Math.PI - Math.PI / 4;
      const start = dir > 0 ? base : base + 0.45;
      const end = dir > 0 ? base + 0.45 : base;
      ctx.beginPath();
      ctx.arc(0, 0, radius, Math.min(start, end), Math.max(start, end));
      ctx.stroke();

      // Arrowhead tip
      const tipAngle = dir > 0 ? end : start;
      const tx = Math.cos(tipAngle) * radius;
      const ty = Math.sin(tipAngle) * radius;
      ctx.save();
      ctx.translate(tx, ty);
      ctx.rotate(tipAngle + (dir > 0 ? Math.PI / 2 : -Math.PI / 2));
      ctx.beginPath();
      ctx.moveTo(0, -5);
      ctx.lineTo(5, 3);
      ctx.lineTo(-5, 3);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  /**
   * Draws both mechanical rings and the stroboscope core in pure 2D canvas.
   */
  draw(ctx, tiltX = 0, tiltY = 0) {
    const offsetX = tiltX * 1.1;
    const offsetY = tiltY * 1.1;
    const scaleX = Math.max(0.55, Math.cos((tiltX * Math.PI) / 180));
    const scaleY = Math.max(0.55, Math.cos((tiltY * Math.PI) / 180));

    // --- 1. OUTER MECHANICAL RING (Aged Brass) ---
    const alignment = this.getAlignment();

    ctx.save();
    ctx.translate(this.cx, this.cy);

    // Soft golden ring glow when outer & inner rings are aligned
    if (alignment.aligned) {
      ctx.strokeStyle = "rgba(243, 210, 122, 0.35)";
      ctx.lineWidth = 34;
      ctx.beginPath();
      ctx.arc(0, 0, this.outerRadius, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Visible rotation direction feedback for outer ring (Q/E)
    this._drawDirectionIndicator(ctx, this.outerRadius + 22, this.outerDir || 0, "#f3d27a");

    ctx.rotate(this.outerAngle);

    // Dark recessed shadow under ring
    ctx.strokeStyle = "rgba(0, 0, 0, 0.7)";
    ctx.lineWidth = 28;
    ctx.beginPath();
    ctx.arc(0, 0, this.outerRadius, 0, Math.PI * 2);
    ctx.stroke();

    // Main brass body
    const brassGrad = ctx.createLinearGradient(
      -this.outerRadius,
      -this.outerRadius,
      this.outerRadius,
      this.outerRadius
    );
    brassGrad.addColorStop(0, "#f3d27a");
    brassGrad.addColorStop(0.35, "#d4a843");
    brassGrad.addColorStop(0.7, "#9c6f26");
    brassGrad.addColorStop(1, "#4f3512");

    ctx.strokeStyle = brassGrad;
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.arc(0, 0, this.outerRadius, 0, Math.PI * 2);
    ctx.stroke();

    // Outer mechanical gear notches
    ctx.fillStyle = "#b8862d";
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI * 2) / 16;
      ctx.save();
      ctx.rotate(a);
      ctx.fillRect(this.outerRadius + 7, -5, 7, 10);
      ctx.restore();
    }

    // Inner obsidian trim line
    ctx.strokeStyle = "#181410";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, this.outerRadius - 6, 0, Math.PI * 2);
    ctx.stroke();

    // 24 degree ticks + 8 brass rivets
    for (let i = 0; i < 24; i++) {
      const a = (i * Math.PI) / 12;
      const major = i % 3 === 0;
      ctx.strokeStyle = major ? "#fff1c2" : "rgba(79, 53, 18, 0.7)";
      ctx.lineWidth = major ? 2.5 : 1.2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (this.outerRadius - 12), Math.sin(a) * (this.outerRadius - 12));
      ctx.lineTo(Math.cos(a) * (this.outerRadius + 6), Math.sin(a) * (this.outerRadius + 6));
      ctx.stroke();

      if (major) {
        ctx.fillStyle = "#2b1d09";
        ctx.beginPath();
        ctx.arc(
          Math.cos(a) * this.outerRadius,
          Math.sin(a) * this.outerRadius,
          3.2,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
    }
    ctx.restore();

    // --- 2. INNER MECHANICAL RING (Dark Gunmetal & Copper) ---
    ctx.save();
    ctx.translate(this.cx + offsetX * 0.45, this.cy + offsetY * 0.45);
    ctx.scale(scaleX, scaleY);

    // Visible rotation direction feedback for inner ring (Z/C)
    this._drawDirectionIndicator(ctx, this.innerRadius + 16, this.innerDir || 0, "#ff9d42");

    ctx.rotate(this.innerAngle);

    // Shadow groove
    ctx.strokeStyle = "rgba(0, 0, 0, 0.65)";
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.arc(0, 0, this.innerRadius, 0, Math.PI * 2);
    ctx.stroke();

    // Dark steel/obsidian ring body
    const metalGrad = ctx.createLinearGradient(
      -this.innerRadius,
      -this.innerRadius,
      this.innerRadius,
      this.innerRadius
    );
    metalGrad.addColorStop(0, "#4c5261");
    metalGrad.addColorStop(0.5, "#23262f");
    metalGrad.addColorStop(1, "#0f1117");
    ctx.strokeStyle = metalGrad;
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(0, 0, this.innerRadius, 0, Math.PI * 2);
    ctx.stroke();

    // Distinguishable burnished copper accent ring
    ctx.strokeStyle = "#c96a32";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, this.innerRadius - 3, 0, Math.PI * 2);
    ctx.stroke();

    // Four copper alignment pointers
    ctx.fillStyle = "#e07a3d";
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      ctx.save();
      ctx.rotate(a);
      ctx.beginPath();
      ctx.moveTo(this.innerRadius - 10, -5);
      ctx.lineTo(this.innerRadius - 22, 0);
      ctx.lineTo(this.innerRadius - 10, 5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    // --- 3. CENTRAL STROBOSCOPE & ROTOR CORE ---
    ctx.save();
    ctx.translate(this.cx + offsetX * 0.75, this.cy + offsetY * 0.75);

    const pulse = 0.65 + 0.35 * Math.sin(this.strobePhase);
    const coreGlow = ctx.createRadialGradient(0, 0, 6, 0, 0, 68);
    coreGlow.addColorStop(0, `rgba(255, 160, 72, ${0.42 * pulse})`);
    coreGlow.addColorStop(1, "rgba(255, 107, 43, 0)");
    ctx.fillStyle = coreGlow;
    ctx.beginPath();
    ctx.arc(0, 0, 68, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(this.rotorAngle);

    // Three brass rotor blades
    for (let i = 0; i < 3; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI * 2) / 3);
      const bladeGrad = ctx.createLinearGradient(-7, -62, 7, -14);
      bladeGrad.addColorStop(0, "#f3d27a");
      bladeGrad.addColorStop(0.55, "#b8862d");
      bladeGrad.addColorStop(1, "#4f3512");
      ctx.fillStyle = bladeGrad;
      ctx.strokeStyle = "#2b1d09";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(-7, -62, 14, 48, 6);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Center hub housing
    ctx.fillStyle = "#f3d27a";
    ctx.strokeStyle = "#3b2a10";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Glowing molten stroboscope eye
    ctx.fillStyle = "#ff6b2b";
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#fff1c2";
    ctx.beginPath();
    ctx.arc(-2, -2, 4 * pulse + 1.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}
