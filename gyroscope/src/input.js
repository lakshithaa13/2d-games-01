/**
 * input.js
 * Handles keyboard and pointer input for controlling the gyroscope.
 */
export class InputHandler {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.pointerActive = false;
    this.pointerDeltaX = 0;
    this.pointerDeltaY = 0;
    this.lastPointerX = 0;
    this.lastPointerY = 0;

    this._onKeyDown = (event) => {
      this.keys.add(event.code);
    };

    this._onKeyUp = (event) => {
      this.keys.delete(event.code);
    };

    this._onPointerDown = (event) => {
      this.pointerActive = true;
      this.lastPointerX = event.clientX;
      this.lastPointerY = event.clientY;
    };

    this._onPointerMove = (event) => {
      if (!this.pointerActive) return;
      this.pointerDeltaX += event.clientX - this.lastPointerX;
      this.pointerDeltaY += event.clientY - this.lastPointerY;
      this.lastPointerX = event.clientX;
      this.lastPointerY = event.clientY;
    };

    this._onPointerUp = () => {
      this.pointerActive = false;
    };

    window.addEventListener("keydown", this._onKeyDown);
    window.addEventListener("keyup", this._onKeyUp);
    this.canvas.addEventListener("pointerdown", this._onPointerDown);
    window.addEventListener("pointermove", this._onPointerMove);
    window.addEventListener("pointerup", this._onPointerUp);
    window.addEventListener("pointercancel", this._onPointerUp);
  }

  /**
   * Returns a normalized tilt input vector from keyboard and pointer drag.
   */
  getTiltInput() {
    let x = 0;
    let y = 0;

    if (this.keys.has("ArrowLeft") || this.keys.has("KeyA")) x -= 1;
    if (this.keys.has("ArrowRight") || this.keys.has("KeyD")) x += 1;
    if (this.keys.has("ArrowUp") || this.keys.has("KeyW")) y -= 1;
    if (this.keys.has("ArrowDown") || this.keys.has("KeyS")) y += 1;

    // Consume accumulated pointer drag movement
    if (this.pointerDeltaX !== 0 || this.pointerDeltaY !== 0) {
      x += this.pointerDeltaX * 0.08;
      y += this.pointerDeltaY * 0.08;
      this.pointerDeltaX = 0;
      this.pointerDeltaY = 0;
    }

    return { x, y };
  }
}
