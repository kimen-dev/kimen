import {
  AttrDeserialize,
  Component,
  Element,
  Event,
  type EventEmitter,
  Method,
  Prop,
  Watch,
  h,
} from '@stencil/core';

import { ScenePlayer } from '../../player/scene-player.js';
import { prepareExplainer } from '../../player/explainer-source.js';

/**
 * Plays a narrated sequence of scenes or shows its storyboard.
 * @whenToUse Present a multi-scene explanation with one playback timeline.
 * @whenNotToUse Present one mechanism in isolation with a standalone scene.
 */
@Component({ tag: 'ki-explainer', styleUrl: '../../player/scene.css', shadow: true })
export class KiExplainer {
  @Element() private host!: HTMLElement;
  private container: HTMLElement | undefined;
  private player?: ScenePlayer<unknown>;

  /** Serialized explainer spec. Takes precedence over a direct application/json script.
   * @catalogRequired
   */
  @Prop() spec?: string;
  /** Locale for formatting and word segmentation. */
  @Prop() locale?: string;
  /** Start playing on initial valid input. */
  @Prop() autoplay = true;
  /** Repeat playback after the final hold. */
  @Prop() loop = true;
  /** Show the controls and enable pointer play on the stage. */
  @Prop() controls = true;
  /** Use continuous frames, step ends or the user’s motion preference or a static storyboard. */
  @Prop() motion: 'auto' | 'full' | 'reduced' | 'storyboard' = 'auto';
  /** Override the current scene's accessible name. Defaults to its scene name. */
  @Prop() stageLabel = '';
  /** Scene position label with {scene} and {total} placeholders. */
  @Prop() sceneLabel = 'Scene {scene} of {total}';
  /** Name of the playback controls group. */
  @Prop() controlsLabel = 'Playback controls';
  /** Label of the play control. */
  @Prop() playLabel = 'Play';
  /** Label of the pause control. */
  @Prop() pauseLabel = 'Pause';
  /** Label of the previous step control. */
  @Prop() previousLabel = 'Previous step';
  /** Label of the next step control. */
  @Prop() nextLabel = 'Next step';
  /** Name of the step selection group. */
  @Prop() stepsLabel = 'Steps';
  /** Label of each step, with a {step} placeholder. */
  @Prop() stepLabel = 'Step {step}';
  /** Label of the timeline control. */
  @Prop() timelineLabel = 'Timeline';
  /** Heading of the invalid input alert. */
  @Prop() errorLabel = 'Unable to display explainer';
  /** Instruction displayed when no single spec is supplied. */
  @Prop() missingSpecLabel = 'Supply one explainer spec.';

  /** Reports the entered scene-local step and its supplied narration. */
  @Event({ eventName: 'ki-step', bubbles: true, composed: true, cancelable: false })
  private stepChange!: EventEmitter<{ index: number; say: string }>;

  /** Reports the zero-based scene index and type when a scene enters. */
  @Event({ eventName: 'ki-scene-change', bubbles: true, composed: true, cancelable: false })
  private sceneChange!: EventEmitter<{ index: number; type: string }>;

  /** Reports completion after the final scene holds. */
  @Event({ eventName: 'ki-end', bubbles: true, composed: true, cancelable: false })
  private completed!: EventEmitter<void>;

  @AttrDeserialize('autoplay')
  @AttrDeserialize('loop')
  @AttrDeserialize('controls')
  protected readDefaultOn(value: string | null): boolean {
    return value !== 'false';
  }

  @Watch('spec')
  @Watch('locale')
  protected inputChanged(): void {
    this.player?.inputsChanged();
  }

  @Watch('autoplay')
  protected playIntentChanged(): void {
    this.player?.autoplayChanged();
  }

  @Watch('loop')
  @Watch('controls')
  @Watch('motion')
  @Watch('stageLabel')
  @Watch('sceneLabel')
  @Watch('controlsLabel')
  @Watch('playLabel')
  @Watch('pauseLabel')
  @Watch('previousLabel')
  @Watch('nextLabel')
  @Watch('stepsLabel')
  @Watch('stepLabel')
  @Watch('timelineLabel')
  @Watch('errorLabel')
  @Watch('missingSpecLabel')
  protected settingsChanged(): void {
    this.player?.settingsChanged();
  }

  connectedCallback(): void {
    this.player?.connect();
  }

  disconnectedCallback(): void {
    this.player?.disconnect();
  }

  componentDidLoad(): void {
    if (!this.container) return;
    this.player = new ScenePlayer(this.host, this.container, prepareExplainer, this, {
      step: (detail) => {
        this.stepChange.emit(detail);
      },
      scene: (detail) => {
        this.sceneChange.emit(detail);
      },
      end: () => {
        this.completed.emit();
      },
    });
    this.player.connect();
  }

  private withPlayer(action: (player: ScenePlayer<unknown>) => void): Promise<void> {
    const player = this.player;
    if (!player) return Promise.resolve();
    const pending = player.whenReady();
    if (pending) {
      return pending.then(() => {
        action(player);
      });
    }
    action(player);
    return Promise.resolve();
  }

  /** Resume playback or restart after completion. */
  @Method()
  play(): Promise<void> {
    return this.withPlayer((player) => {
      player.play();
    });
  }

  /** Pause playback at its current position. */
  @Method()
  pause(): Promise<void> {
    return this.withPlayer((player) => {
      player.pause();
    });
  }

  /** Display a piece time in authored seconds and keep the current play intent. */
  @Method()
  seek(seconds: number): Promise<void> {
    return this.withPlayer((player) => {
      player.seek(seconds);
    });
  }

  /** Play the selected zero-based piece-wide step and pause at its end. */
  @Method()
  goToStep(index: number): Promise<void> {
    return this.withPlayer((player) => {
      player.goToStep(index);
    });
  }

  render() {
    return (
      <div
        ref={(node) => {
          this.container = node;
        }}
      />
    );
  }
}
