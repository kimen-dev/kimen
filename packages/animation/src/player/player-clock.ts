import type { Schedule } from '../contracts/scene-definition.js';
import { stepEnd } from '../contracts/step-end.js';

export { stepEnd };

export interface PlaybackSchedule extends Schedule {
  readonly stepEnds?: readonly number[];
}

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

export const playbackEpsilon = 1e-8;

/** One player’s clock. All wall time arrives from its caller in milliseconds. */
export class PlayerClock {
  #schedule: PlaybackSchedule;
  #timing: PlaybackTiming;
  #elapsed = 0;
  #step = 0;
  #playing = false;
  #positioned = false;
  #completed = false;
  #origin: number | undefined;
  #stop: number | undefined;

  constructor(schedule: PlaybackSchedule, timing: PlaybackTiming) {
    this.#schedule = schedule;
    this.#timing = timing;
  }

  configure(timing: PlaybackTiming, schedule = this.#schedule): void {
    this.#elapsed = (this.#elapsed / this.#timing.tempo) * timing.tempo;
    this.#timing = timing;
    if (schedule === this.#schedule) return;
    this.#schedule = schedule;
    this.#updateStep();
    if (this.#stop !== undefined) this.#stop = this.#stepEnd(this.#step);
  }

  frame(): PlaybackFrame {
    return {
      time: Math.min(this.#schedule.duration, this.#elapsed / this.#timing.tempo),
      index: this.#step,
      playing: this.#playing,
    };
  }

  /** A paused player with no playback position yet can display its first step as a poster. */
  get poster(): boolean {
    return !this.#positioned;
  }

  sleep(): void {
    this.#origin = undefined;
  }

  play(): readonly number[] {
    const restart = this.#completed;
    const steps = restart ? this.seek(0) : [];
    this.#positioned = true;
    this.#playing = true;
    return steps;
  }

  pause(): void {
    this.#playing = false;
    this.sleep();
  }

  seek(seconds: number): readonly number[] {
    if (!Number.isFinite(seconds)) return [];
    this.#positioned = true;
    this.#stop = undefined;
    this.#completed = false;
    this.#elapsed = Math.min(this.#schedule.duration, Math.max(0, seconds)) * this.#timing.tempo;
    this.sleep();
    const before = this.#step;
    this.#updateStep();
    return before === this.#step ? [] : [this.#step];
  }

  #updateStep(): void {
    const now = this.frame().time + playbackEpsilon;
    const next = this.#schedule.steps.findIndex(([time]) => time > now);
    this.#step = (next === -1 ? this.#schedule.steps.length : next) - 1;
  }

  #stepEnd(index: number): number {
    return this.#schedule.stepEnds?.[index] ?? stepEnd(this.#schedule, index);
  }

  goToStep(index: number): readonly number[] {
    if (!Number.isInteger(index)) return [];
    const selected = Math.min(Math.max(0, index), this.#schedule.steps.length - 1);
    const step = this.#schedule.steps[selected];
    if (!step) return [];
    const changed = this.seek(step[0]);
    this.#stop = this.#stepEnd(selected);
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
    if (stop !== undefined && this.frame().time + playbackEpsilon >= stop) {
      this.#elapsed = stop * this.#timing.tempo;
      this.#stop = undefined;
      this.pause();
      return { steps, ended: false };
    }
    const now = this.frame().time;
    for (let index = this.#step + 1; index < this.#schedule.steps.length; index += 1) {
      const start = this.#schedule.steps[index]?.[0];
      if (start === undefined || start > now + playbackEpsilon) break;
      this.#step = index;
      steps.push(index);
    }
    const completion = (this.#schedule.duration + this.#timing.hold) * this.#timing.tempo;
    const ended = this.#elapsed + playbackEpsilon >= completion;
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
