/**
 * player.js
 * The main playable GYROFORGE character: a Clockwork Automaton.
 * Handles movement, jumping, simple animations, and AABB collision detection.
 */
export class Player {
  constructor(x, y) {
    this.startX = x;
    this.startY = y;

    // Bounding box dimensions (used for collision detection)
    this.width = 30;
    this.height = 44;

    this.reset();
  }

  reset() {
    this.x = this.startX;
    this.y = this.startY;
    this.vx = 0;
    this.vy = 0;
    this.grounded = false;
    this.facing = 1; // 1 = right, -1 = left
    this.animTime = 0;

    // Jump system state
    this.jumpBufferTimer = 0;
    this.jumpHeld = false;
    this.landTimer = 0;
  }

  /**
   * Updates player physics, animation state, and resolves collisions.
   * @param {number} dt - Delta time in seconds.
   * @param {object} inputState - { moveX, jump, windForce = 0 }
   * @param {Array} platforms - Solid rectangular platforms { x, y, w, h }
   * @param {object} bounds - { width, height, floorY, padX }
   */
  update(dt, inputState, platforms, bounds) {
    const moveSpeed = 260;
    const accel = 2200;
    const friction = 1800;
    const turnBoost = 1.6;
    const gravity = 1150;
    const fallGravityScale = 1.25;
    const maxFallSpeed = 680;
    const jumpStrength = 500;
    const jumpBufferDuration = 0.12;

    // Horizontal acceleration, responsive turn-around, and friction
    if (inputState.moveX !== 0) {
      const reversing = this.vx !== 0 && Math.sign(inputState.moveX) !== Math.sign(this.vx);
      const effectiveAccel = reversing ? accel * turnBoost : accel;
      this.vx += inputState.moveX * effectiveAccel * dt;
      this.vx = Math.max(-moveSpeed, Math.min(moveSpeed, this.vx));
      this.facing = inputState.moveX > 0 ? 1 : -1;
    } else if (this.vx !== 0) {
      const decel = friction * dt;
      if (Math.abs(this.vx) <= decel) {
        this.vx = 0;
      } else {
        this.vx -= Math.sign(this.vx) * decel;
      }
    }

    // Apply gentle forge wind influence (stronger when airborne, easy to counter)
    const wind = inputState.windForce || 0;
    if (wind !== 0) {
      const windScale = this.grounded ? 0.35 : 0.85;
      this.vx = Math.max(-moveSpeed, Math.min(moveSpeed, this.vx + wind * windScale * dt));
    }

    // Edge-triggered jump buffering (prevents unintended repeated jumps when held)
    const jumpPressed = inputState.jump && !this.jumpHeld;
    this.jumpHeld = inputState.jump;

    if (jumpPressed) {
      this.jumpBufferTimer = jumpBufferDuration;
    } else if (this.jumpBufferTimer > 0) {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    }

    // Execute buffered jump when grounded
    if (this.jumpBufferTimer > 0 && this.grounded) {
      this.vy = -jumpStrength;
      this.grounded = false;
      this.jumpBufferTimer = 0;
    }

    // Smooth gravity (slightly faster downward arc for crisp landing)
    const effectiveGravity = this.vy > 0 ? gravity * fallGravityScale : gravity;
    this.vy = Math.min(maxFallSpeed, this.vy + effectiveGravity * dt);

    // Move horizontally & clamp to forge walls
    this.x += this.vx * dt;
    const minX = bounds.padX;
    const maxX = bounds.width - bounds.padX - this.width;
    if (this.x < minX) {
      this.x = minX;
      this.vx = 0;
    } else if (this.x > maxX) {
      this.x = maxX;
      this.vx = 0;
    }

    // Move vertically & resolve platform / floor collisions
    const wasGrounded = this.grounded;
    const prevBottom = this.y + this.height;
    this.y += this.vy * dt;
    this.grounded = false;

    // One-way top landing collision on brass forge platforms
    if (this.vy >= 0) {
      for (const p of platforms) {
        const withinX = this.x + this.width > p.x && this.x < p.x + p.w;
        const crossedTop = prevBottom <= p.y + 8 && this.y + this.height >= p.y;
        if (withinX && crossedTop) {
          this.y = p.y - this.height;
          this.vy = 0;
          this.grounded = true;
          break;
        }
      }
    }

    // Solid forge floor collision
    if (this.y + this.height >= bounds.floorY) {
      this.y = bounds.floorY - this.height;
      this.vy = 0;
      this.grounded = true;
    }

    // Landing detection feedback timer
    if (this.grounded && !wasGrounded) {
      this.landTimer = 0.1;
    } else if (this.landTimer > 0) {
      this.landTimer = Math.max(0, this.landTimer - dt);
    }

    // Animation timer
    this.animTime += dt * (Math.abs(this.vx) > 15 ? 10 : 3);
  }

  /**
   * Renders the Clockwork Automaton in the brass & obsidian steampunk style.
   */
  draw(ctx) {
    const cx = this.x + this.width / 2;
    const cy = this.y + this.height;

    const isMoving = Math.abs(this.vx) > 15 && this.grounded;
    const walkSwing = isMoving ? Math.sin(this.animTime) * 6 : 0;
    const idleBob = this.grounded && !isMoving ? Math.sin(this.animTime) * 1.5 : 0;

    // Subtle squash/stretch when jumping or falling
    let scaleX = 1;
    let scaleY = 1;
    if (!this.grounded) {
      if (this.vy < -60) {
        scaleX = 0.92;
        scaleY = 1.08;
      } else if (this.vy > 80) {
        scaleX = 1.06;
        scaleY = 0.94;
      }
    }

    ctx.save();
    ctx.translate(cx, cy + idleBob);
    ctx.scale(this.facing * scaleX, scaleY);

    // Ground shadow
    if (this.grounded) {
      ctx.fillStyle = "rgba(0, 0, 0, 0.42)";
      ctx.beginPath();
      ctx.ellipse(0, 0, 14, 4, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Thruster ember glow while rising in the air
    if (!this.grounded && this.vy < 0) {
      const glow = ctx.createRadialGradient(-9, -14, 2, -9, -10, 14);
      glow.addColorStop(0, "rgba(255, 224, 163, 0.95)");
      glow.addColorStop(0.5, "rgba(255, 107, 43, 0.7)");
      glow.addColorStop(1, "rgba(255, 107, 43, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(-9, -8, 12, 0, Math.PI * 2);
      ctx.fill();
    }

    // Brass steam backpack
    ctx.fillStyle = "#5e4116";
    ctx.strokeStyle = "#2b1d09";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-14, -30, 8, 18, 3);
    ctx.fill();
    ctx.stroke();

    // Back leg
    ctx.fillStyle = "#3a2d1b";
    ctx.beginPath();
    ctx.roundRect(-6 - walkSwing, -13, 6, 13, 2);
    ctx.fill();

    // Front leg
    ctx.fillStyle = "#9c6f26";
    ctx.beginPath();
    ctx.roundRect(1 + walkSwing, -13, 6, 13, 2);
    ctx.fill();

    // Obsidian & brass torso
    const torsoGrad = ctx.createLinearGradient(-10, -32, 10, -10);
    torsoGrad.addColorStop(0, "#d4a843");
    torsoGrad.addColorStop(0.55, "#8f6522");
    torsoGrad.addColorStop(1, "#3b2a10");
    ctx.fillStyle = torsoGrad;
    ctx.strokeStyle = "#22190c";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(-10, -31, 20, 20, 5);
    ctx.fill();
    ctx.stroke();

    // Glowing molten Aether core on chest
    ctx.fillStyle = "#ff6b2b";
    ctx.beginPath();
    ctx.arc(2, -21, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffe0a3";
    ctx.beginPath();
    ctx.arc(2.5, -21.5, 1.8, 0, Math.PI * 2);
    ctx.fill();

    // Automaton head / brass helmet
    const headGrad = ctx.createLinearGradient(-9, -45, 9, -30);
    headGrad.addColorStop(0, "#f3d27a");
    headGrad.addColorStop(0.6, "#b8862d");
    headGrad.addColorStop(1, "#4f3512");
    ctx.fillStyle = headGrad;
    ctx.beginPath();
    ctx.roundRect(-9, -44, 18, 15, 6);
    ctx.fill();
    ctx.stroke();

    // Obsidian visor slot & glowing eye
    ctx.fillStyle = "#0b0d12";
    ctx.beginPath();
    ctx.roundRect(-2, -40, 10, 6, 3);
    ctx.fill();

    ctx.fillStyle = "#ff9d42";
    ctx.beginPath();
    ctx.arc(4, -37, 2.3, 0, Math.PI * 2);
    ctx.fill();

    // Small articulated brass arm
    ctx.strokeStyle = "#d4a843";
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(0, -25);
    ctx.lineTo(7 - walkSwing * 0.6, -17);
    ctx.stroke();

    ctx.restore();
  }
}
