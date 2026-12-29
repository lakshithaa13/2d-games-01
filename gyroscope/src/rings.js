/**
 * rings.js
 * Collectible Outer (brass) and Inner (copper/dark-metal) ring objects.
 */
export function createRingCollectibles() {
  return [
    { type: "outer", x: 96, y: 472, radius: 13, collected: false, bob: 0, burst: 0 },
    { type: "outer", x: 704, y: 472, radius: 13, collected: false, bob: 1.8, burst: 0 },
    { type: "inner", x: 245, y: 472, radius: 12, collected: false, bob: 0.9, burst: 0 },
    { type: "inner", x: 555, y: 472, radius: 12, collected: false, bob: 2.7, burst: 0 },
  ];
}

/**
 * Updates bobbing animations, collection bursts, and player overlap checks.
 */
export function updateRingCollectibles(rings, player, dt) {
  const px = player.x + player.width / 2;
  const py = player.y + player.height / 2;

  for (const r of rings) {
    r.bob += dt * 3;
    if (r.burst > 0) {
      r.burst = Math.min(1, r.burst + dt * 2.8);
    }

    if (!r.collected) {
      const dist = Math.hypot(px - r.x, py - r.y);
      if (dist <= r.radius + 22) {
        r.collected = true;
        r.burst = 0.01;
      }
    }
  }
}

/**
 * Returns counts for outer, inner, and total collected rings.
 */
export function getRingProgress(rings) {
  let outerCollected = 0;
  let outerTotal = 0;
  let innerCollected = 0;
  let innerTotal = 0;

  for (const r of rings) {
    if (r.type === "outer") {
      outerTotal += 1;
      if (r.collected) outerCollected += 1;
    } else {
      innerTotal += 1;
      if (r.collected) innerCollected += 1;
    }
  }

  return {
    outerCollected,
    outerTotal,
    innerCollected,
    innerTotal,
    totalCollected: outerCollected + innerCollected,
    total: outerTotal + innerTotal,
  };
}

/**
 * Draws outer (brass) and inner (copper) collectible ring objects and bursts.
 */
export function drawRingCollectibles(ctx, rings) {
  ctx.save();

  for (const r of rings) {
    const bobY = r.y + Math.sin(r.bob) * 3.5;

    // Collection burst feedback
    if (r.burst > 0 && r.burst < 1) {
      ctx.save();
      ctx.strokeStyle =
        r.type === "outer"
          ? `rgba(243, 210, 122, ${1 - r.burst})`
          : `rgba(255, 138, 61, ${1 - r.burst})`;
      ctx.lineWidth = 3 * (1 - r.burst) + 1;
      ctx.beginPath();
      ctx.arc(r.x, bobY, r.radius + r.burst * 28, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    if (r.collected) continue;

    // Subtle ambient glow
    const glow = ctx.createRadialGradient(r.x, bobY, 2, r.x, bobY, 22);
    if (r.type === "outer") {
      glow.addColorStop(0, "rgba(243, 210, 122, 0.45)");
      glow.addColorStop(1, "rgba(243, 210, 122, 0)");
    } else {
      glow.addColorStop(0, "rgba(224, 100, 36, 0.5)");
      glow.addColorStop(1, "rgba(224, 100, 36, 0)");
    }
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(r.x, bobY, 22, 0, Math.PI * 2);
    ctx.fill();

    // Miniature metallic ring
    ctx.strokeStyle = r.type === "outer" ? "#f3d27a" : "#e07a3d";
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.arc(r.x, bobY, r.radius, 0, Math.PI * 2);
    ctx.stroke();

    // Inner dark metal bevel
    ctx.strokeStyle = r.type === "outer" ? "#5e4116" : "#262932";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(r.x, bobY, r.radius - 3, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}
