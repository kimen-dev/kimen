import type { Schedule } from '../contracts/scene-definition.js';

export interface PlaybackTiming {
  readonly tempo: number;
  readonly hold: number;
}

export interface PlaybackUpdate {
  readonly steps: readonly number[];
  readonly ended: boolean;
}

export interface PlaybackFrame {
  readonly time: number;
  readonly index: number;
  readonly playing: boolean;
}

export function playbackTiming(tempo: number, hold: number): PlaybackTiming {
  return {
    tempo: tempo >= 0.25 && tempo <= 4 ? tempo : 1,
    hold: hold >= 0 && hold <= 10 ? hold : 1.4,
  };
}

const epsilon = 1e-8;

export function stepEnd(schedule: Schedule, index: number): number {
  const following = schedule.steps[index + 1];
  if (!following) return schedule.duration;
  const start = schedule.steps[index]?.[0] ?? 0;
  return Math.max(start, (Math.round(following[0] * 1000) - 1) / 1000);
}

/** One player’s clock. All wall time arrives from its caller in milliseconds. */
export class PlayerClock {
  readonly #schedule: Schedule;
  #timing: PlaybackTiming;
  #elapsed = 0;
  #step = 0;
  #playing = false;
  #completed = false;
  #origin: number | undefined;
  #stop: number | undefined;

  constructor(schedule: Schedule, timing: PlaybackTiming) {
    this.#schedule = schedule;
    this.#timing = timing;
  }

  configure(timing: PlaybackTiming): void {
    this.#elapsed = (this.#elapsed / this.#timing.tempo) * timing.tempo;
    this.#timing = timing;
  }

  frame(): PlaybackFrame {
    return {
      time: Math.min(this.#schedule.duration, this.#elapsed / this.#timing.tempo),
      index: this.#step,
      playing: this.#playing,
    };
  }

  sleep(): void {
    this.#origin = undefined;
  }

  play(): readonly number[] {
    const restart = this.#completed;
    const steps = restart ? this.seek(0) : [];
    this.#playing = true;
    return steps;
  }

  pause(): void {
    this.#playing = false;
    this.sleep();
  }

  seek(seconds: number): readonly number[] {
    if (!Number.isFinite(seconds)) return [];
    this.#stop = undefined;
    this.#completed = false;
    this.#elapsed = Math.min(this.#schedule.duration, Math.max(0, seconds)) * this.#timing.tempo;
    this.sleep();
    const before = this.#step;
    const now = this.frame().time + epsilon;
    const next = this.#schedule.steps.findIndex(([time]) => time > now);
    this.#step = (next === -1 ? this.#schedule.steps.length : next) - 1;
    return before === this.#step ? [] : [this.#step];
  }

  goToStep(index: number): readonly number[] {
    if (!Number.isInteger(index)) return [];
    const selected = Math.min(Math.max(0, index), this.#schedule.steps.length - 1);
    const step = this.#schedule.steps[selected];
    if (!step) return [];
    const changed = this.seek(step[0]);
    this.#stop = stepEnd(this.#schedule, selected);
    this.play();
    return changed;
  }

  sample(stamp: number): PlaybackUpdate {
    const steps: number[] = [];
    if (!this.#playing || this.#completed || !Number.isFinite(stamp))
      return { steps, ended: false };
    const previous = this.#origin;
    this.#origin = stamp;
    if (previous === undefined) return { steps, ended: false };
    this.#elapsed += Math.max(0, Math.min(50, stamp - previous)) / 1000;
    const stop = this.#stop;
    if (stop !== undefined && this.frame().time + epsilon >= stop) {
      this.#elapsed = stop * this.#timing.tempo;
      this.#stop = undefined;
      this.pause();
      return { steps, ended: false };
    }
    const now = this.frame().time;
    for (let index = this.#step + 1; index < this.#schedule.steps.length; index += 1) {
      const start = this.#schedule.steps[index]?.[0];
      if (start === undefined || start > now + epsilon) break;
      this.#step = index;
      steps.push(index);
    }
    const completion = (this.#schedule.duration + this.#timing.hold) * this.#timing.tempo;
    const ended = this.#elapsed + epsilon >= completion;
    if (ended) {
      this.#elapsed = completion;
      this.#completed = true;
    }
    return { steps, ended };
  }

  /** Settle completion after the caller has dispatched the end event. */
  finish(loop: boolean): readonly number[] {
    if (!this.#completed) return [];
    if (this.#playing && loop) {
      this.seek(0);
      return [0];
    }
    this.pause();
    return [];
  }
}
