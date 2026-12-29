/**
 * hazards.js
 * Mechanical forge hazards:
 * - Predictable patrolling gears
 * - Overhead mechanical pistons with clear warning indicators
 */
export function createHazards() {
  return {
    gears: [
      {
        x: 195,
        y: 496,
        minX: 150,
        maxX: 255,
        radius: 17,
        speed: 48,
        dir: 1,
        angle: 0,
      },
      {
        x: 605,
        y: 496,
        minX: 545,
        maxX: 650,
        radius: 17,
        speed: 48,
        dir: -1,
        angle: 0,
      },
    ],
    pistons: [
      {
        x: 382,
        w: 36,
        topY: 10,
        maxExtend: 165,
        extend: 0,
        phase: "idle", // idle -> warning -> slam -> retract
        timer: 0,
      },
    ],
    hitCooldown: 0,
    hitFlash: 0,
  };
}

/**
 * Updates hazard positions, piston warning cycles, and checks player collisions.
 * Returns true if the player was struck this frame.
 */
export function updateHazards(hazards, player, dt) {
  if (hazards.hitCooldown > 0) hazards.hitCooldown = Math.max(0, hazards.hitCooldown - dt);
  if (hazards.hitFlash > 0) hazards.hitFlash = Math.max(0, hazards.hitFlash - dt);

  const px = player.x + player.width / 2;
  const py = player.y + player.height / 2;
  let struck = false;

  // 1. Update patrolling gears
  for (const g of hazards.gears) {
    g.x += g.dir * g.speed * dt;
    if (g.x >= g.maxX) {
      g.x = g.maxX;
      g.dir = -1;
    } else if (g.x <= g.minX) {
      g.x = g.minX;
      g.dir = 1;
    }
    g.angle += g.dir * 3.2 * dt;

    if (hazards.hitCooldown <= 0) {
      const dist = Math.hypot(px - g.x, py - g.y);
      if (dist < g.radius + 11) {
        struck = true;
      }
    }
  }

  // 2. Update overhead pistons (predictable beginner-friendly cycle)
  for (const p of hazards.pistons) {
    p.timer += dt;

    if (p.phase === "idle" && p.timer >= 2.6) {
      p.phase = "warning";
      p.timer = 0;
    } else if (p.phase === "warning" && p.timer >= 1.1) {
      p.phase = "slam";
      p.timer = 0;
    } else if (p.phase === "slam") {
      p.extend = Math.min(p.maxExtend, p.extend + 360 * dt);
      if (p.extend >= p.maxExtend && p.timer >= 0.7) {
        p.phase = "retract";
        p.timer = 0;
      }
    } else if (p.phase === "retract") {
      p.extend = Math.max(0, p.extend - 110 * dt);
      if (p.extend <= 0) {
        p.phase = "idle";
        p.timer = 0;
      }
    }

    // Check AABB collision against extended piston head
    if (hazards.hitCooldown <= 0 && p.extend > 20) {
      const headY = p.topY + p.extend;
      const headH = 22;
      const overlapX = player.x + player.width > p.x && player.x < p.x + p.w;
      const overlapY = player.y + player.height > headY && player.y < headY + headH;
      if (overlapX && overlapY) {
        struck = true;
      }
    }
  }

  if (struck) {
    hazards.hitCooldown = 1.0;
    hazards.hitFlash = 0.4;
    player.reset();
  }

  return struck;
}

/**
 * Draws patrolling gears, overhead pistons, and clear warning signals.
 */
export function drawHazards(ctx, hazards) {
  ctx.save();

  // 1. Patrolling brass & iron gears
  for (const g of hazards.gears) {
    // Subtle track groove
    ctx.strokeStyle = "rgba(224, 100, 36, 0.25)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(g.minX, g.y);
    ctx.lineTo(g.maxX, g.y);
    ctx.stroke();

    ctx.save();
    ctx.translate(g.x, g.y);
    ctx.rotate(g.angle);

    const teeth = 8;
    const outerR = g.radius + 5;
    const innerR = g.radius - 2;
    const step = (Math.PI * 2) / teeth;

    ctx.beginPath();
    for (let i = 0; i < teeth; i++) {
      const a0 = i * step;
      const a1 = a0 + step * 0.25;
      const a2 = a0 + step * 0.5;
      const a3 = a0 + step * 0.75;
      if (i === 0) ctx.moveTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
      else ctx.lineTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
      ctx.lineTo(Math.cos(a1) * outerR, Math.sin(a1) * outerR);
      ctx.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
      ctx.lineTo(Math.cos(a3) * innerR, Math.sin(a3) * innerR);
    }
    ctx.closePath();
    ctx.fillStyle = "#5c3b1e";
    ctx.strokeStyle = "#e06424";
    ctx.lineWidth = 1.5;
    ctx.fill();
    ctx.stroke();

    // Glowing warning hub
    ctx.fillStyle = "#ff8a3d";
    ctx.beginPath();
    ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 2. Mechanical pistons + warning guides
  for (const p of hazards.pistons) {
    // Warning indicator strip before slamming
    if (p.phase === "warning") {
      const blink = 0.25 + 0.35 * Math.abs(Math.sin(p.timer * 14));
      ctx.fillStyle = `rgba(255, 107, 43, ${blink})`;
      ctx.fillRect(p.x + 2, p.topY, p.w - 4, p.maxExtend + 22);

      ctx.fillStyle = "#ffe0a3";
      ctx.font = "700 13px ui-monospace, SFMono-Regular, Consolas, monospace";
      ctx.textAlign = "center";
      ctx.fillText("▼ ! ▼", p.x + p.w / 2, p.topY + 46);
    }

    // Steel piston shaft
    ctx.fillStyle = "#2b303c";
    ctx.strokeStyle = "#5c6475";
    ctx.lineWidth = 1.5;
    ctx.fillRect(p.x + p.w * 0.28, p.topY, p.w * 0.44, p.extend);
    ctx.strokeRect(p.x + p.w * 0.28, p.topY, p.w * 0.44, p.extend);

    // Heavy brass & ember piston head
    const headY = p.topY + p.extend;
    ctx.fillStyle = p.phase === "warning" ? "#c2410c" : "#8f6522";
    ctx.strokeStyle = p.phase === "warning" ? "#ffe0a3" : "#2b1d09";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(p.x, headY, p.w, 22, 3);
    ctx.fill();
    ctx.stroke();

    // Hazard stripe on bottom edge
    ctx.fillStyle = "#ff6b2b";
    ctx.fillRect(p.x + 4, headY + 15, p.w - 8, 4);
  }

  // Subtle screen edge flash on hit
  if (hazards.hitFlash > 0) {
    ctx.fillStyle = `rgba(224, 100, 36, ${hazards.hitFlash * 0.45})`;
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  }

  ctx.restore();
}
