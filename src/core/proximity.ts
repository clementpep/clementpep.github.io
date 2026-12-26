import { Spring } from './motion.ts';

// Two critically damped responses to the same input. A moving hand leaves
// a short wake, a still hand leaves only a local pull. Coordinates are CSS
// pixels in the fullscreen stage, independent of the WebGL quality tier.
export class Proximity {
  readonly x = new Spring();
  readonly y = new Spring();
  readonly tailX = new Spring();
  readonly tailY = new Spring();
  readonly presence = new Spring();

  move(x: number, y: number) {
    // Re-enter at the new location without tracing a path across the canvas.
    if (!this.presence.target && this.presence.value < 0.015) {
      this.x.set(x);
      this.y.set(y);
      this.tailX.set(x);
      this.tailY.set(y);
    }
    this.x.target = this.tailX.target = x;
    this.y.target = this.tailY.target = y;
    this.presence.target = 1;
  }
  leave() {
    this.presence.target = 0;
  }
  reset() {
    this.presence.set(0);
  }
  update(dt: number) {
    if (!this.presence.target && !this.presence.value) return;
    this.presence.follow(dt, this.presence.target ? 19 : 10.5);
    this.x.follow(dt, 31);
    this.y.follow(dt, 31);
    this.tailX.follow(dt, 10.5);
    this.tailY.follow(dt, 10.5);
  }
}
