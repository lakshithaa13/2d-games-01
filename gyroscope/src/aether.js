/**
 * aether.js
 * Glowing mechanical Aether Energy Node objective system.
 */
export function createAetherNodes() {
  return [
    { x: 136, y: 382, radius: 14, activated: false, pulse: 0, burst: 0 },
    { x: 321, y: 328, radius: 14, activated: false, pulse: 1.4, burst: 0 },
    { x: 502, y: 278, radius: 14, activated: false, pulse: 2.8, burst: 0 },
    { x: 673, y: 342, radius: 14, activated: false, pulse: 4.1, burst: 0 },
  ];
}

/**
 * Updates node hover animations, activation bursts, and checks player overlap.
 */
export function updateAetherNodes(nodes, player, dt) {
  const px = player.x + player.width / 2;
  const py = player.y + player.height / 2;

  for (const node of nodes) {
    node.pulse += dt * 3.5;

    if (node.burst > 0) {
      node.burst = Math.min(1, node.burst + dt * 2.4);
    }

    if (!node.activated) {
      const dist = Math.hypot(px - node.x, py - node.y);
      if (dist <= node.radius + 22) {
        node.activated = true;
        node.burst = 0.01;
      }
    }
  }
}

/**
 * Returns { activated, total, remaining } progress counts.
 */
export function getAetherProgress(nodes) {
  const total = nodes.length;
  const activated = nodes.filter((n) => n.activated).length;
  return {
    activated,
    total,
    remaining: total - activated,
  };
}

/**
 * Renders glowing mechanical Aether energy nodes with activation bursts.
 */
export function drawAetherNodes(ctx, nodes) {
  ctx.save();

  for (const node of nodes) {
    const bobY = node.y + Math.sin(node.pulse) * 4;
    const glowScale = 0.8 + 0.2 * Math.sin(node.pulse * 1.4);

    // Expanding energy ring burst on activation
    if (node.burst > 0 && node.burst < 1) {
      ctx.save();
      ctx.strokeStyle = `rgba(243, 210, 122, ${1 - node.burst})`;
      ctx.lineWidth = 3 * (1 - node.burst) + 1;
      ctx.beginPath();
      ctx.arc(node.x, bobY, node.radius + node.burst * 34, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Outer ambient glow
    const aura = ctx.createRadialGradient(node.x, bobY, 2, node.x, bobY, 28 * glowScale);
    if (node.activated) {
      aura.addColorStop(0, "rgba(243, 210, 122, 0.55)");
      aura.addColorStop(1, "rgba(243, 210, 122, 0)");
    } else {
      aura.addColorStop(0, "rgba(56, 189, 248, 0.65)");
      aura.addColorStop(1, "rgba(56, 189, 248, 0)");
    }
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(node.x, bobY, 28 * glowScale, 0, Math.PI * 2);
    ctx.fill();

    // Brass mechanical diamond housing
    ctx.save();
    ctx.translate(node.x, bobY);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = "#2b2010";
    ctx.strokeStyle = node.activated ? "#f3d27a" : "#9c6f26";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-10, -10, 20, 20, 3);
    ctx.fill();
    ctx.stroke();

    // Glowing inner Aether crystal
    ctx.fillStyle = node.activated ? "#f3d27a" : "#7dd3fc";
    ctx.beginPath();
    ctx.roundRect(-5.5, -5.5, 11, 11, 2);
    ctx.fill();

    // Bright center spark
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}
