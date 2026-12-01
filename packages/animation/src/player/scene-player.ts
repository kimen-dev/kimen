import { sceneSchedule, type Schedule } from '../contracts/scene-definition.js';
import { sceneIssueText, validateScene } from '../contracts/scene-validation.js';
import { sceneFont } from '../engine/metrics.js';
import { type SceneDefinition, Stage } from '../engine/stage.js';
import { PlayerClock, playbackTiming, stepEnd } from './player-clock.js';
import { sceneContrastLimit } from './scene-contrast.js';
import { sceneLoop } from './scene-loop.js';
import {
  sceneEase,
  sceneLocale,
  sceneMoreContrast,
  textMeasurer,
  watchSceneTheme,
} from './scene-theme.js';

const namespace = 'http://www.w3.org/2000/svg';
const playIcon = 'M6 4l14 8-14 8z';
const pauseIcon = 'M9 5H6v14h3zM18 5h-3v14h3z';
const previousIcon = 'm15 18-6-6 6-6';
const nextIcon = 'm9 18 6-6-6-6';

export interface SceneProps {
  spec?: string | undefined;
  locale?: string | undefined;
  autoplay: boolean;
  loop: boolean;
  controls: boolean;
  motion: string;
  stageLabel: string;
  controlsLabel: string;
  playLabel: string;
  pauseLabel: string;
  previousLabel: string;
  nextLabel: string;
  stepsLabel: string;
  stepLabel: string;
  timelineLabel: string;
  errorLabel: string;
  missingSpecLabel: string;
}

interface SceneView {
  svg: SVGSVGElement;
  caption: HTMLElement;
  controls: HTMLElement;
  fontProbes: readonly HTMLSpanElement[];
  setPlaying?: (playing: boolean) => void;
  stepButtons?: readonly HTMLButtonElement[];
  timeline?: HTMLInputElement;
}

function readSpec(host: HTMLElement, explicit: string | null | undefined): string | undefined {
  if (typeof explicit === 'string') return explicit;
  const scripts = [...host.children].filter(
    (child) => child.localName === 'script' && child.getAttribute('type') === 'application/json',
  );
  return scripts.length === 1 ? (scripts[0]?.textContent ?? '') : undefined;
}

function element<Tag extends keyof HTMLElementTagNameMap>(
  document: Document,
  tag: Tag,
  attributes: Record<string, string>,
): HTMLElementTagNameMap[Tag] {
  const part = document.createElement(tag);
  for (const [key, value] of Object.entries(attributes)) part.setAttribute(key, value);
  return part;
}

function controlGlyph(button: HTMLButtonElement, path: string): SVGPathElement {
  const doc = button.ownerDocument;
  const icon = doc.createElementNS(namespace, 'svg');
  icon.setAttribute('viewBox', '0 0 24 24');
  icon.setAttribute('aria-hidden', 'true');
  icon.setAttribute('fill', 'none');
  icon.setAttribute('stroke', 'currentColor');
  icon.setAttribute('stroke-linecap', 'round');
  icon.setAttribute('stroke-linejoin', 'round');
  const glyph = doc.createElementNS(namespace, 'path');
  glyph.setAttribute('d', path);
  icon.append(glyph);
  button.append(icon);
  return glyph;
}

export class ScenePlayer<Data> {
  readonly host: HTMLElement;
  readonly #root: HTMLElement;
  readonly #definition: SceneDefinition<Data>;
  readonly #props: SceneProps;
  readonly #events: { step(detail: { index: number; say: string }): void; end(): void };
  #view: SceneView | undefined;
  #stage: Stage<Data> | undefined;
  #clock: PlayerClock | undefined;
  #schedule: Schedule | undefined;
  #data: Data | undefined;
  #say: readonly string[] = [];
  #script: MutationObserver | undefined;
  #loop: ReturnType<typeof sceneLoop> | undefined;
  #fontObserver: ResizeObserver | undefined;
  #fontWidths: number[] = [];
  #unwatch: (() => void) | undefined;
  #fontListener: (() => void) | undefined;
  #themeDirty = true;
  #specDirty = true;
  #fontDirty = true;
  #controlsDirty = true;
  #parsed: string | undefined;
  #locale = 'en';
  #inputReady = false;
  #buildKey = '';
  #reduced = false;
  #connected = false;
  #paintKey = '';

  constructor(
    host: HTMLElement,
    root: HTMLElement,
    definition: SceneDefinition<Data>,
    props: SceneProps,
    events: { step(detail: { index: number; say: string }): void; end(): void },
  ) {
    this.host = host;
    this.#root = root;
    this.#definition = definition;
    this.#props = props;
    this.#events = events;
  }

  connect(): void {
    if (this.#connected) return;
    this.#connected = true;
    const doc = this.host.ownerDocument;
    const markFonts = () => {
      this.#fontDirty = true;
      this.#request();
    };
    this.#script = new MutationObserver(() => {
      this.inputsChanged();
    });
    this.#script.observe(this.host, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['type'],
    });
    this.#watchTheme();
    doc.fonts.addEventListener('loadingdone', markFonts);
    doc.fonts.addEventListener('loadingerror', markFonts);
    this.#fontListener = () => {
      doc.fonts.removeEventListener('loadingdone', markFonts);
      doc.fonts.removeEventListener('loadingerror', markFonts);
    };
    void doc.fonts.ready.then(() => {
      if (this.#connected && this.host.ownerDocument === doc) markFonts();
    });
    this.#specDirty = true;
    this.#themeDirty = true;
    this.#loop = sceneLoop(doc);
    this.#loop.connect(this);
    if (this.#view) this.#watchFont(this.#view.fontProbes);
    this.#refresh();
  }

  disconnect(): void {
    if (!this.#connected) return;
    this.#connected = false;
    this.#loop?.disconnect(this);
    this.#loop = undefined;
    this.#fontObserver?.disconnect();
    this.#stage?.dispose();
    this.#fontDirty = true;
    this.#script?.disconnect();
    this.#unwatch?.();
    this.#fontListener?.();
  }

  inputsChanged(): void {
    this.#specDirty = true;
    this.#request();
  }

  settingsChanged(): void {
    this.#themeDirty = true;
    this.#controlsDirty = true;
    this.#request();
  }

  autoplayChanged(): void {
    if (this.#props.autoplay) this.play();
    else this.pause();
  }

  sleep(): void {
    this.#clock?.sleep();
  }

  play(): void {
    this.#refresh();
    this.#present(this.#clock?.play() ?? []);
    this.#request();
  }

  pause(): void {
    this.#clock?.pause();
    this.#present([]);
  }

  seek(time: number): void {
    this.#refresh();
    this.#present(this.#clock?.seek(time) ?? []);
  }

  goToStep(index: number): void {
    this.#refresh();
    this.#present(this.#clock?.goToStep(index) ?? []);
    this.#request();
  }

  run(stamp: number, eligible: boolean): boolean {
    this.#refresh();
    const clock = this.#clock;
    if (!eligible || !clock?.frame().playing) return false;
    const { steps, ended } = clock.sample(stamp);
    this.#present(steps);
    if (ended && clock === this.#clock) {
      this.#events.end();
      this.#refresh();
      if (clock === this.#clock) this.#present(clock.finish(this.#props.loop));
    }
    return this.#connected && !!this.#clock?.frame().playing;
  }

  #request(): void {
    this.#loop?.request();
  }

  #watchFont(probes: readonly HTMLSpanElement[]): void {
    this.#fontObserver?.disconnect();
    const Observer = this.host.ownerDocument.defaultView?.ResizeObserver;
    if (!Observer) return;
    this.#fontObserver = new Observer(() => {
      if (probes.every((probe, index) => probe.offsetWidth === this.#fontWidths[index])) return;
      this.#fontDirty = true;
      this.#request();
    });
    for (const probe of probes) this.#fontObserver.observe(probe);
  }

  #watchTheme(): void {
    this.#unwatch?.();
    this.#unwatch = watchSceneTheme(this.host, () => {
      this.#themeDirty = true;
      this.#paintKey = '';
      this.#watchTheme();
      this.#request();
    });
  }

  #refresh(): void {
    if (!this.#connected) return;
    const requestedLocale = sceneLocale(this.host, this.#props.locale);
    if (this.#specDirty || requestedLocale !== this.#locale) {
      const raw = readSpec(this.host, this.#props.spec);
      const replace = !this.#inputReady || raw !== this.#parsed;
      this.#inputReady = true;
      this.#parsed = raw;
      this.#specDirty = false;
      const localeChanged = this.#locale !== requestedLocale;
      this.#locale = requestedLocale;
      if (replace || localeChanged) {
        this.#validate(raw, replace);
        if (!this.#clock) return;
        this.#themeDirty = true;
        this.#controlsDirty = true;
        this.#build();
        this.#present(replace ? [0] : []);
      }
    }
    if (this.#themeDirty || this.#fontDirty || this.#controlsDirty) {
      this.#build();
      this.#present([]);
    }
  }

  #validate(raw: string | undefined, replace: boolean): void {
    const result =
      raw === undefined
        ? undefined
        : validateScene<Data>(this.#definition.descriptor, raw, this.#locale);
    if (!result?.ok) {
      this.#clock = undefined;
      this.#view = undefined;
      this.#fontObserver?.disconnect();
      this.#stage?.dispose();
      this.#stage = undefined;
      this.#data = undefined;
      this.#schedule = undefined;
      const errors = result?.issues.map(sceneIssueText) ?? [this.#props.missingSpecLabel];
      const doc = this.host.ownerDocument;
      const alert = element(doc, 'div', { role: 'alert', class: 'error' });
      const heading = element(doc, 'strong', {});
      heading.textContent = this.#props.errorLabel;
      const list = element(doc, 'ul', {});
      for (const message of errors) {
        const row = element(doc, 'li', {});
        row.textContent = message;
        list.append(row);
      }
      alert.append(heading, list);
      this.#root.replaceChildren(alert);
      return;
    }
    const { data, say } = result.value;
    this.#data = data;
    this.#say = say;
    this.#schedule = sceneSchedule(this.#definition.descriptor, data);
    if (!replace && this.#clock) return;
    this.#clock = new PlayerClock(this.#schedule, playbackTiming(1, 1.4));
    if (this.#props.autoplay) this.#clock.play();
    this.#buildKey = '';
    this.#paintKey = '';
    const doc = this.host.ownerDocument;
    const svg = doc.createElementNS(namespace, 'svg');
    svg.classList.add('stage');
    svg.setAttribute('part', 'stage');
    svg.setAttribute('role', 'img');
    svg.addEventListener('click', () => {
      if (this.#props.controls) this.#toggle();
    });
    const caption = element(doc, 'div', {
      class: 'caption',
      part: 'caption',
      'aria-live': 'polite',
      'aria-atomic': 'true',
    });
    const controls = element(doc, 'div', { class: 'controls', part: 'controls', role: 'group' });
    const fontClip = element(doc, 'span', { class: 'font-probe-clip', 'aria-hidden': 'true' });
    const fontProbes = (['body', 'mono', 'display'] as const).map((family) => {
      const probe = element(doc, 'span', { class: 'font-probe' });
      probe.textContent = 'Hamburgefontsiv 0123456789';
      probe.style.fontFamily = sceneFont(family);
      return probe;
    });
    fontClip.append(...fontProbes);
    this.#view = { svg, caption, controls, fontProbes };
    this.#root.replaceChildren(svg, caption, controls, fontClip);
    this.#watchFont(fontProbes);
  }

  #build(): void {
    const view = this.#view;
    const data = this.#data;
    const schedule = this.#schedule;
    const clock = this.#clock;
    if (!view || data === undefined || !schedule || !clock) return;
    const win = this.host.ownerDocument.defaultView;
    if (!win) return;
    const computed = win.getComputedStyle(this.host);
    const setting = (token: string, semantic = '') =>
      computed.getPropertyValue(`--ki-scene-${token}`).trim() ||
      (semantic ? computed.getPropertyValue(`--ki-${semantic}`).trim() : '');
    const number = (token: string, fallback: number, semantic = '') => {
      const raw = setting(token, semantic);
      const value = raw === '' ? Number.NaN : Number(raw);
      return Number.isFinite(value) ? value : fallback;
    };
    const physical = (value: string, fallback: number) => {
      const amount = Number.parseFloat(value);
      if (!Number.isFinite(amount) || amount < 0) return fallback;
      return value.endsWith('rem')
        ? amount *
            Number.parseFloat(
              win.getComputedStyle(this.host.ownerDocument.documentElement).fontSize,
            )
        : amount;
    };
    const timing = playbackTiming(
      number('tempo', 1, 'motion-narrative-tempo'),
      number('hold', 1.4, 'motion-narrative-hold'),
    );
    clock.configure(timing);
    this.#reduced =
      this.#props.motion === 'reduced' ||
      (this.#props.motion !== 'full' && win.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const direction = computed.direction === 'rtl' ? 'rtl' : 'ltr';
    const rawScale = number('font-scale', 1, 'typography-narrative-scale');
    const fontScale = rawScale >= 0.5 && rawScale <= 3 ? rawScale : 1;
    const radiusScale = physical(setting('radius', 'corner-panel'), 10) / 10;
    const markRadiusScale = physical(setting('radius-mark', 'radius-xs'), 4) / 4;
    const rise = number('rise', 8, 'motion-narrative-rise');
    const easing = setting('easing', 'motion-narrative-easing');
    const { fontFamily, fontStyle, letterSpacing } = computed;
    const labelSize = number('label-size', 16, 'typography-narrative-label-size');
    const detailSize = number('detail-size', 13, 'typography-narrative-detail-size');
    const labelWeight = number('label-weight', 600, 'typography-narrative-label-weight');
    const noteWeight = number('note-weight', 450, 'typography-narrative-note-weight');
    for (const probe of view.fontProbes) {
      probe.style.fontSize = `${String(labelSize * fontScale)}px`;
      probe.style.fontWeight = String(labelWeight);
    }
    const dim = Math.max(0, Math.min(1, number('dim', 0.72, 'motion-narrative-dim')));
    const buildKey = JSON.stringify([
      this.#locale,
      direction,
      fontScale,
      radiusScale,
      markRadiusScale,
      rise,
      easing,
      fontFamily,
      ...view.fontProbes.map((probe) => win.getComputedStyle(probe).fontFamily),
      fontStyle,
      letterSpacing,
      labelSize,
      detailSize,
      labelWeight,
      noteWeight,
      dim,
    ]);
    if (buildKey !== this.#buildKey || this.#fontDirty) {
      this.#stage?.dispose();
      this.#stage = new Stage(view.svg, this.#definition, data, {
        locale: this.#locale,
        direction,
        fontScale,
        radiusScale,
        markRadiusScale,
        rise,
        dim,
        contrastLimit: sceneContrastLimit(view.svg, () => sceneMoreContrast(this.host)),
        labelSize,
        detailSize,
        labelWeight,
        noteWeight,
        ease: sceneEase(easing),
        measureText: textMeasurer(view.svg, direction),
      });
      this.#paintKey = '';
      this.#buildKey = buildKey;
      this.#fontWidths = view.fontProbes.map((probe) => probe.offsetWidth);
    }
    view.svg.setAttribute('aria-label', this.#props.stageLabel);
    if (this.#controlsDirty) this.#makeControls(view, schedule);
    this.#themeDirty = false;
    this.#fontDirty = false;
    this.#controlsDirty = false;
  }

  #makeControls(view: SceneView, schedule: Schedule): void {
    const doc = this.host.ownerDocument;
    view.controls.replaceChildren();
    view.controls.hidden = !this.#props.controls;
    view.svg.toggleAttribute('data-playable', this.#props.controls);
    view.controls.setAttribute('aria-label', this.#props.controlsLabel);
    if (!this.#props.controls) {
      delete view.setPlaying;
      delete view.stepButtons;
      delete view.timeline;
      return;
    }
    const button = (label: string, click: () => void) => {
      const node = element(doc, 'button', { type: 'button', tabindex: '0', 'aria-label': label });
      node.addEventListener('click', click);
      const press = (event: KeyboardEvent) => {
        if (event.key === ' ') node.toggleAttribute('data-ki-pressed', event.type === 'keydown');
      };
      node.addEventListener('keydown', press);
      node.addEventListener('keyup', press);
      node.addEventListener('blur', () => {
        node.removeAttribute('data-ki-pressed');
      });
      return node;
    };
    const steps = element(doc, 'div', {
      class: 'steps',
      role: 'group',
      'aria-label': this.#props.stepsLabel,
    });
    const number = new Intl.NumberFormat(this.#locale);
    const stepButtons = schedule.steps.map((_, index) =>
      button(this.#props.stepLabel.replace('{step}', number.format(index + 1)), () => {
        this.goToStep(index);
      }),
    );
    steps.append(...stepButtons);
    const playButton = button(this.#props.playLabel, () => {
      this.#toggle();
    });
    const previous = button(this.#props.previousLabel, () => {
      this.goToStep((this.#clock?.frame().index ?? 0) - 1);
    });
    const next = button(this.#props.nextLabel, () => {
      this.goToStep((this.#clock?.frame().index ?? 0) + 1);
    });
    previous.classList.add('direction');
    next.classList.add('direction');
    const playGlyph = controlGlyph(playButton, playIcon);
    controlGlyph(previous, previousIcon);
    controlGlyph(next, nextIcon);
    const timeline = element(doc, 'input', {
      class: 'timeline',
      part: 'timeline',
      type: 'range',
      min: '0',
      max: String(schedule.duration),
      step: '0.001',
      'aria-label': this.#props.timelineLabel,
    });
    timeline.addEventListener('input', () => {
      this.seek(timeline.valueAsNumber);
    });
    view.controls.style.setProperty('--_step-count', String(stepButtons.length));
    view.controls.append(playButton, previous, steps, next, timeline);
    view.stepButtons = stepButtons;
    view.timeline = timeline;
    let wasPlaying = false;
    view.setPlaying = (playing) => {
      if (playing === wasPlaying) return;
      wasPlaying = playing;
      playButton.setAttribute(
        'aria-label',
        playing ? this.#props.pauseLabel : this.#props.playLabel,
      );
      playGlyph.setAttribute('d', playing ? pauseIcon : playIcon);
    };
  }

  #toggle(): void {
    if (this.#clock?.frame().playing) this.pause();
    else this.play();
  }

  #paint(time: number, index: number): void {
    const view = this.#view;
    const schedule = this.#schedule;
    if (!view || !schedule) return;
    const frame = this.#reduced ? stepEnd(schedule, index) : time;
    const paint = String(frame);
    if (paint !== this.#paintKey) {
      this.#stage?.render(frame);
      this.#paintKey = paint;
    }
    const say = this.#say[index] ?? '';
    if (view.caption.textContent !== say) view.caption.textContent = say;
    view.stepButtons?.forEach((button, step) => {
      if (step === index) button.setAttribute('aria-current', 'step');
      else button.removeAttribute('aria-current');
    });
    if (view.timeline) {
      view.timeline.valueAsNumber = time;
      const progress = view.timeline.valueAsNumber / schedule.duration;
      view.timeline.style.setProperty('--_timeline-progress', `${String(progress * 100)}%`);
    }
  }

  #present(steps: readonly number[]): void {
    const clock = this.#clock;
    if (!clock) return;
    const { time, index, playing } = clock.frame();
    this.#paint(time, index);
    this.#view?.setPlaying?.(playing);
    for (const entered of steps) {
      // A stalled display can cross several very short authored cues at once.
      if (entered !== index) this.#paint(this.#schedule?.steps[entered]?.[0] ?? time, entered);
      else this.#paint(time, index);
      this.#events.step({ index: entered, say: this.#say[entered] ?? '' });
      if (clock !== this.#clock) break;
    }
  }
}
