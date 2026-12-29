/**
 * conveyor.js
 * Mechanical conveyor belt platform with animated treads and reversal tied to chamber objectives.
 */
export function createConveyor() {
  return {
    x: 280,
    y: 472,
    w: 240,
    h: 18,
    dir: 1, // 1 = right (forward), -1 = left (reversed)
    speed: 95,
    scrollOffset: 0,
    flashTimer: 0,
    lastActivatedCount: 0,
  };
}

/**
 * Updates conveyor animation, reversal from Aether node progress, and pushes player when grounded on it.
 */
export function updateConveyor(conveyor, player, aetherActivatedCount, dt) {
  // Reverse direction whenever a new Aether node is activated
  if (aetherActivatedCount !== conveyor.lastActivatedCount) {
    conveyor.lastActivatedCount = aetherActivatedCount;
    if (aetherActivatedCount > 0) {
      conveyor.dir *= -1;
      conveyor.flashTimer = 1.1;
    }
  }

  if (conveyor.flashTimer > 0) {
    conveyor.flashTimer = Math.max(0, conveyor.flashTimer - dt);
  }

  // Smooth belt tread scroll
  conveyor.scrollOffset = (conveyor.scrollOffset + conveyor.dir * conveyor.speed * dt) % 24;

  // Carry the player smoothly when standing on the conveyor belt
  const onBelt =
    player.grounded &&
    player.x + player.width > conveyor.x &&
    player.x < conveyor.x + conveyor.w &&
    Math.abs(player.y + player.height - conveyor.y) <= 2;

  if (onBelt) {
    player.x += conveyor.dir * conveyor.speed * dt;
  }
}

/**
 * Draws the mechanical conveyor belt with rotating brass rollers, moving treads, and reversal feedback.
 */
export function drawConveyor(ctx, conveyor) {
  const { x, y, w, h, dir, scrollOffset, flashTimer } = conveyor;
  const isReversed = dir < 0;

  ctx.save();

  // Main dark metal housing
  ctx.fillStyle = "#181b24";
  ctx.strokeStyle = flashTimer > 0 ? "#ffe0a3" : isReversed ? "#e06424" : "#9c6f26";
  ctx.lineWidth = flashTimer > 0 ? 2.6 : 1.8;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, h / 2);
  ctx.fill();
  ctx.stroke();

  // Animated directional chevron treads clipped inside belt
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x + 8, y + 2, w - 16, h - 4, 6);
  ctx.clip();

  ctx.strokeStyle = isReversed ? "#ff8a3d" : "#f3d27a";
  ctx.lineWidth = 2;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  const step = 24;
  for (let tx = x - step + scrollOffset; tx < x + w + step; tx += step) {
    const midY = y + h / 2;
    const tip = dir > 0 ? 5 : -5;
    ctx.beginPath();
    ctx.moveTo(tx - tip, midY - 4);
    ctx.lineTo(tx + tip, midY);
    ctx.lineTo(tx - tip, midY + 4);
    ctx.stroke();
  }
  ctx.restore();

  // Left and right brass end rollers
  for (const rx of [x + 9, x + w - 9]) {
    const ry = y + h / 2;
    ctx.fillStyle = "#d4a843";
    ctx.strokeStyle = "#3b2a10";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(rx, ry, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#181b24";
    ctx.beginPath();
    ctx.arc(rx, ry, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Clear reversal status label above the belt when flashing
  if (flashTimer > 0) {
    ctx.globalAlpha = Math.min(1, flashTimer * 1.4);
    ctx.fillStyle = isReversed ? "#ff9d42" : "#f3d27a";
    ctx.font = "700 12px ui-monospace, SFMono-Regular, Consolas, monospace";
    ctx.textAlign = "center";
    ctx.fillText(isReversed ? "◄ CONVEYOR REVERSED" : "CONVEYOR FORWARD ►", x + w / 2, y - 8);
  }

  ctx.restore();
}
