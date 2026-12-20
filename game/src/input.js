// Keyboard and mouse input: held-key steering, mouse position steering,
// wheel throttle, and click routing for hangar / modal buttons.

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.mouseX = 0.5;
    this.mouseY = 0.5;
    this.mouseSteer = false;
    this.wheelDelta = 0;
    this.onKey = null;    // (code) => void, discrete presses
    this.onClick = null;  // (x, y) in logical 1280x480 coords
    this.onFirstGesture = null;

    window.addEventListener("keydown", (event) => {
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(event.code)) event.preventDefault();
      if (!event.repeat) {
        this.gesture();
        if (this.onKey) this.onKey(event.code);
      }
      this.keys.add(event.code);
    });
    window.addEventListener("keyup", (event) => this.keys.delete(event.code));
    canvas.addEventListener("mousemove", (event) => {
      const rect = canvas.getBoundingClientRect();
      this.mouseX = (event.clientX - rect.left) / rect.width;
      this.mouseY = (event.clientY - rect.top) / rect.height;
      this.mouseSteer = true;
    });
    canvas.addEventListener("mouseleave", () => { this.mouseSteer = false; });
    canvas.addEventListener("wheel", (event) => {
      event.preventDefault();
      this.wheelDelta += event.deltaY < 0 ? 0.06 : -0.06;
    }, { passive: false });
    canvas.addEventListener("click", (event) => {
      this.gesture();
      const rect = canvas.getBoundingClientRect();
      const x = ((event.clientX - rect.left) / rect.width) * 1280;
      const y = ((event.clientY - rect.top) / rect.height) * 480;
      if (this.onClick) this.onClick(x, y);
    });
  }

  gesture() {
    if (this.onFirstGesture) this.onFirstGesture();
  }

  // Continuous steering vector for the physics step.
  steering() {
    const k = this.keys;
    let throttleDelta = 0, pitchInput = 0, bankInput = 0;
    if (k.has("KeyW")) throttleDelta += 1;
    if (k.has("KeyS")) throttleDelta -= 1;
    if (k.has("ArrowUp")) pitchInput += 1;
    if (k.has("ArrowDown")) pitchInput -= 1;
    if (k.has("ArrowLeft") || k.has("KeyA")) bankInput -= 1;
    if (k.has("ArrowRight") || k.has("KeyD")) bankInput += 1;
    if (this.mouseSteer && pitchInput === 0 && bankInput === 0) {
      bankInput = Math.max(-1, Math.min(1, (this.mouseX - 0.5) * 2.4));
      pitchInput = Math.max(-1, Math.min(1, (0.5 - this.mouseY) * 2.2));
      if (Math.abs(bankInput) < 0.12) bankInput = 0;
      if (Math.abs(pitchInput) < 0.12) pitchInput = 0;
    }
    return { throttleDelta, pitchInput, bankInput };
  }

  consumeWheel() {
    const delta = this.wheelDelta;
    this.wheelDelta = 0;
    return delta;
  }
}

export function hit(rect, x, y) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}
