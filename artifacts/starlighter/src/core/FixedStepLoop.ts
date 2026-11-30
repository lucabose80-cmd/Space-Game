export const FIXED_STEP_SECONDS = 1 / 60;
export const MAX_FRAME_DELTA_SECONDS = 0.25;
export const MAX_STEPS_PER_FRAME = 8;

export interface FramePlan {
  steps: number;
  alpha: number;
}

export class FixedStepClock {
  private previousTime = 0;
  private accumulator = 0;
  private started = false;

  reset(nowSeconds: number): void {
    this.previousTime = nowSeconds;
    this.accumulator = 0;
    this.started = true;
  }

  advance(nowSeconds: number): FramePlan {
    if (!this.started) {
      this.reset(nowSeconds);
      return { steps: 0, alpha: 0 };
    }
    const delta = Math.min(Math.max(0, nowSeconds - this.previousTime), MAX_FRAME_DELTA_SECONDS);
    this.previousTime = nowSeconds;
    this.accumulator += delta;

    const steps = Math.min(
      Math.floor(this.accumulator / FIXED_STEP_SECONDS),
      MAX_STEPS_PER_FRAME,
    );
    this.accumulator -= steps * FIXED_STEP_SECONDS;
    if (steps === MAX_STEPS_PER_FRAME) this.accumulator = Math.min(this.accumulator, FIXED_STEP_SECONDS);
    return { steps, alpha: this.accumulator / FIXED_STEP_SECONDS };
  }
}
