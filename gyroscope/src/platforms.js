/**
 * platforms.js
 * Metallic mechanical forge platforms with stable and unstable states.
 */
export function createChamberPlatforms() {
  return [
    { x: 64, y: 422, w: 145, h: 16, state: "stable", timer: 0, active: true },
    { x: 256, y: 368, w: 130, h: 16, state: "unstable", timer: 0, active: true },
    { x: 432, y: 318, w: 140, h: 16, state: "stable", timer: 0, active: true },
    { x: 608, y: 382, w: 130, h: 16, state: "unstable", timer: 0, active: true },
  ];
}

/**
 * Updates unstable platforms (shake -> collapse briefly -> restore).
 */
export function updatePlatforms(platforms, player, dt) {
  const shakeDuration = 0.85;
  const respawnDuration = 2.2;

  for (const p of platforms) {
    if (p.state !== "unstable") continue;

    if (p.active) {
      // Check if player is currently standing on top of this platform
      const onTop =
        player.grounded &&
        player.x + player.width > p.x &&
        player.x < p.x + p.w &&
        Math.abs(player.y + player.height - p.y) <= 2;

      if (onTop || p.timer > 0) {
        p.timer += dt;
        if (p.timer >= shakeDuration) {
          p.active = false;
          p.timer = 0;
        }
      }
    } else {
      // Wait and restore the platform
      p.timer += dt;
      if (p.timer >= respawnDuration) {
        p.active = true;
        p.timer = 0;
      }
    }
  }
}

/**
 * Draws all forge platforms with metallic brass (stable) or dark-ember (unstable) styling.
 */
export function drawPlatforms(ctx, platforms) {
  ctx.save();

  for (const p of platforms) {
    // Inactive (collapsed) unstable platform shows a faint dashed brass outline
    if (!p.active) {
      ctx.strokeStyle = "rgba(224, 100, 36, 0.35)";
      ctx.setLineDash([6, 6]);
      ctx.lineWidth = 1.5;
      ctx.strokeRect(p.x, p.y, p.w, p.h);
      ctx.setLineDash([]);
      continue;
    }

    const isShaking = p.state === "unstable" && p.timer > 0;
    const shakeX = isShaking ? Math.sin(p.timer * 55) * 2.5 : 0;
    const px = p.x + shakeX;
    const py = p.y;

    // Underside shadow bracket
    ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
    ctx.fillRect(px + 6, py + p.h, p.w - 12, 5);

    // Metallic body gradient
    const grad = ctx.createLinearGradient(px, py, px, py + p.h);
    if (p.state === "stable") {
      grad.addColorStop(0, "#f3d27a");
      grad.addColorStop(0.35, "#9c6f26");
      grad.addColorStop(1, "#4f3512");
    } else {
      grad.addColorStop(0, isShaking ? "#ff9d42" : "#5c5346");
      grad.addColorStop(0.4, isShaking ? "#c2410c" : "#302b28");
      grad.addColorStop(1, "#171412");
    }

    ctx.fillStyle = grad;
    ctx.strokeStyle = p.state === "stable" ? "#241908" : isShaking ? "#ff9d42" : "#6b3a1e";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(px, py, p.w, p.h, 4);
    ctx.fill();
    ctx.stroke();

    // Rivets on both ends
    ctx.fillStyle = p.state === "stable" ? "#2b1d09" : "#ff6b2b";
    ctx.beginPath();
    ctx.arc(px + 10, py + p.h / 2, 2.3, 0, Math.PI * 2);
    ctx.arc(px + p.w - 10, py + p.h / 2, 2.3, 0, Math.PI * 2);
    ctx.fill();

    // Subtle center seam on unstable platforms
    if (p.state === "unstable") {
      ctx.strokeStyle = isShaking ? "rgba(255, 224, 163, 0.85)" : "rgba(224, 100, 36, 0.5)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(px + p.w / 2 - 6, py + 2);
      ctx.lineTo(px + p.w / 2 + 2, py + p.h / 2);
      ctx.lineTo(px + p.w / 2 - 4, py + p.h - 2);
      ctx.stroke();
    }
  }

  ctx.restore();
}
