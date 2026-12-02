import type { ExplainerScene } from '../contracts/explainer-validation.js';
import { sceneSchedule, type Schedule } from '../contracts/scene-definition.js';
import {
  sceneTextFit,
  type SceneTextFitWarning,
  sceneTextWarningMessage,
} from '../contracts/scene-text-fit.js';
import { sceneIssueText, validateScene } from '../contracts/scene-validation.js';
import { sceneFont } from '../engine/metrics.js';
import { type SceneDefinition, Stage } from '../engine/stage.js';
import { storyboardFrames } from '../engine/storyboard.js';
import { explainerTimeline } from './explainer-timeline.js';
import { PlayerClock, playbackTiming, stepEnd } from './player-clock.js';
import { sceneContrastLimit } from './scene-contrast.js';
import { sceneLoop } from './scene-loop.js';
import { type ScenePaintHost, scenePaintSettled, waitForScenePaint } from './scene-settled.js';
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
  stageLabel?: string | undefined;
  unknownSceneLabel?: string;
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
  sceneLabel?: string;
}

interface PreparedScene<Data> {
  readonly definition: SceneDefinition<Data>;
  readonly scene: Omit<ExplainerScene, 'data'> & { readonly data: Data };
}

export interface PreparedPiece<Data> {
  readonly title?: string;
  readonly locale: string;
  readonly scenes: readonly PreparedScene<Data>[];
}

type PreparedInput<Data> = PreparedPiece<Data> | readonly string[];
type PieceSource<Data> = (
  raw: string,
  locale: (requested?: string) => string,
) => Promise<PreparedInput<Data>>;

function isPiece<Data>(input: PreparedInput<Data>): input is PreparedPiece<Data> {
  return 'scenes' in input;
}

interface StepDetail {
  index: number;
  say: string;
}
interface SceneDetail {
  index: number;
  type: string;
}

interface SceneView {
  layers: HTMLElement;
  fitStatus: HTMLElement;
  position?: HTMLElement;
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
  #source: SceneDefinition<Data> | PieceSource<Data> | undefined;
  readonly #props: SceneProps;
  readonly #events: {
    step(detail: StepDetail): void;
    end(): void;
    scene?(detail: SceneDetail): void;
  };
  #view: SceneView | undefined;
  readonly #fitWarnings = new Map<PreparedScene<Data>, Map<string, SceneTextFitWarning>>();
  #fitDirty = false;
  #stages = new Map<number, { svg: SVGSVGElement; stage: Stage<Data>; time: number }>();
  #storyStages: Stage<Data>[] = [];
  #makeStage: ((svg: SVGSVGElement, scene: PreparedScene<Data>) => Stage<Data>) | undefined;
  #clock: PlayerClock | undefined;
  #schedule: Schedule | undefined;
  #piece: PreparedPiece<Data> | undefined;
  #timeline: ReturnType<typeof explainerTimeline> | undefined;
  #timingKey = '';
  #storyboard = false;
  #storyDirty = true;
  #lastScene = -1;
  #revision = 0;
  #paintGeneration = 0;
  #requestedLocale = '';
  #localeInput: string | undefined;
  #pending: { ready?: Promise<void> } | undefined;
  #initialCue = false;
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
  #number = new Intl.NumberFormat('en');
  #inputReady = false;
  #buildKey = '';
  #reduced = false;
  #connected = false;

  constructor(
    host: HTMLElement,
    root: HTMLElement,
    source: SceneDefinition<Data> | PieceSource<Data> | undefined,
    props: SceneProps,
    events: { step(detail: StepDetail): void; end(): void; scene?(detail: SceneDetail): void },
  ) {
    this.host = host;
    this.#root = root;
    this.#source = source;
    this.#props = props;
    this.#events = events;
  }

  connect(): void {
    if (this.#connected) return;
    this.#connected = true;
    const doc = this.host.ownerDocument;
    const view = doc.defaultView;
    const host = this.host as ScenePaintHost;
    const settle: () => Promise<void> = () =>
      waitForScenePaint(
        () =>
          host[scenePaintSettled] === settle
            ? {
                generation: this.#paintGeneration + this.#revision,
                ready:
                  !this.#pending &&
                  !this.#specDirty &&
                  (!this.#piece || (!this.#fontDirty && !this.#themeDirty && !this.#controlsDirty)),
                playing: this.#clock?.frame().playing ?? false,
              }
            : undefined,
        doc.fonts,
        () => new Promise<number>((resolve) => view?.requestAnimationFrame(resolve)),
      );
    host[scenePaintSettled] = settle;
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
      if (host[scenePaintSettled] === settle) Reflect.deleteProperty(host, scenePaintSettled);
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
    this.#revision += 1;
    if (this.#pending) {
      this.#pending = undefined;
      this.#inputReady = false;
    }
    this.#clock?.sleep();
    this.#loop?.disconnect(this);
    this.#loop = undefined;
    this.#fontObserver?.disconnect();
    for (const { stage } of this.#stages.values()) stage.dispose();
    this.#disposeStory();
    this.#fontDirty = true;
    this.#script?.disconnect();
    this.#unwatch?.();
    this.#fontListener?.();
  }

  setDefinition(definition: SceneDefinition<Data> | undefined): void {
    this.#source = definition;
    this.#inputReady = false;
    this.inputsChanged();
  }

  inputsChanged(): void {
    this.#specDirty = true;
    this.#request();
  }

  layoutChanged(): void {
    this.#buildKey = '';
    this.#themeDirty = true;
    this.#request();
  }

  settingsChanged(): void {
    this.#themeDirty = true;
    this.#controlsDirty = true;
    this.#request();
  }

  whenReady(): Promise<void> | undefined {
    this.#refresh();
    return this.#pending?.ready?.then(() => this.whenReady());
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
    const restart = this.#clock?.play() ?? [];
    if (restart.length) this.#revision += 1;
    this.#present(restart);
    this.#request();
  }

  pause(): void {
    this.#clock?.pause();
    this.#present([]);
  }

  seek(time: number): void {
    this.#refresh();
    if (Number.isFinite(time)) this.#revision += 1;
    this.#present(this.#clock?.seek(time) ?? []);
  }

  goToStep(index: number): void {
    this.#refresh();
    if (Number.isInteger(index)) this.#revision += 1;
    this.#present(this.#clock?.goToStep(index) ?? []);
    this.#request();
  }

  run(stamp: number, eligible: boolean): boolean {
    this.#refresh();
    const clock = this.#clock;
    if (!eligible || !clock?.frame().playing) return false;
    const revision = this.#revision;
    const { steps, ended } = clock.sample(stamp);
    this.#present(steps);
    if (ended && this.#isCurrent(clock, revision)) {
      this.#events.end();
      this.#refresh();
      if (this.#isCurrent(clock, revision)) {
        const restart = clock.finish(this.#props.loop);
        if (restart.length) this.#lastScene = -1;
        this.#present(restart);
      }
    }
    return this.#connected && !!this.#clock?.frame().playing;
  }

  #request(): void {
    this.#paintGeneration += 1;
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
      for (const paint of this.#stages.values()) paint.time = -1;
      this.#storyDirty = true;
      this.#watchTheme();
      this.#request();
    });
  }

  #refresh(): void {
    if (!this.#connected) return;
    const requestedLocale = sceneLocale(this.host, this.#props.locale);
    if (this.#specDirty || requestedLocale !== this.#requestedLocale) {
      const raw = readSpec(this.host, this.#props.spec);
      const replace = !this.#inputReady || raw !== this.#parsed;
      const localeChanged =
        this.#requestedLocale !== requestedLocale ||
        (typeof this.#source === 'function' && this.#props.locale !== this.#localeInput);
      this.#localeInput = this.#props.locale;
      this.#inputReady = true;
      this.#parsed = raw;
      this.#specDirty = false;
      this.#requestedLocale = requestedLocale;
      if (replace || localeChanged) this.#prepare(raw, replace, requestedLocale);
    }
    if (!this.#piece || this.#pending) return;
    const storyboard = this.#props.motion === 'storyboard';
    if (!this.#view || storyboard !== this.#storyboard) this.#mountView(storyboard);
    if (this.#themeDirty || this.#fontDirty || this.#controlsDirty) {
      this.#build();
      if (this.#storyboard) {
        this.#showStoryboard();
        this.#showFitWarnings();
      } else {
        const first = this.#initialCue;
        this.#initialCue = false;
        this.#present(first ? [0] : []);
      }
    }
  }

  #prepare(raw: string | undefined, replace: boolean, requestedLocale: string): void {
    const source = this.#source;
    if (raw === undefined) {
      this.#pending = undefined;
      this.#accept([this.#props.missingSpecLabel], replace);
    } else if (!source) {
      this.#accept([this.#props.unknownSceneLabel ?? this.#props.missingSpecLabel], replace);
    } else if (typeof source !== 'function') {
      const result = validateScene<Data>(source.descriptor, raw, requestedLocale);
      this.#accept(
        result.ok
          ? {
              locale: requestedLocale,
              scenes: [{ definition: source, scene: { ...result.value, transition: 'cut' } }],
            }
          : result.issues.map(sceneIssueText),
        replace,
      );
    } else {
      const pending: { ready?: Promise<void> } = {};
      this.#pending = pending;
      if (replace) {
        this.#clearView();
        this.#root.replaceChildren();
      }
      const locale = (preferred?: string) => sceneLocale(this.host, this.#props.locale, preferred);
      const apply = (input: PreparedInput<Data>) => {
        if (this.#pending !== pending) return;
        this.#pending = undefined;
        // A script or prop can change before the scheduled observer refresh.
        if (raw !== readSpec(this.host, this.#props.spec)) {
          this.#inputReady = false;
          this.inputsChanged();
          return;
        }
        this.#accept(input, replace);
        this.#refresh();
        this.#request();
      };
      pending.ready = source(raw, locale).then(apply, () => {
        apply([]);
      });
    }
  }

  #disposeStory(): void {
    for (const stage of this.#storyStages) stage.dispose();
    this.#storyStages.length = 0;
  }

  #clearStages(): void {
    this.#fitWarnings.clear();
    this.#fitDirty = true;
    for (const { stage } of this.#stages.values()) stage.dispose();
    this.#stages.clear();
    this.#disposeStory();
  }

  #clearView(): void {
    this.#clock = undefined;
    this.#view = undefined;
    this.#piece = undefined;
    this.#schedule = undefined;
    this.#timeline = undefined;
    this.#fontObserver?.disconnect();
    this.#clearStages();
    this.#makeStage = undefined;
  }

  #accept(input: PreparedInput<Data>, replace: boolean): void {
    if (!isPiece(input)) {
      this.#clearView();
      const doc = this.host.ownerDocument;
      const alert = element(doc, 'div', { role: 'alert', class: 'error' });
      const heading = element(doc, 'strong', {});
      heading.textContent = this.#props.errorLabel;
      const list = element(doc, 'ul', {});
      for (const message of input) {
        const row = element(doc, 'li', {});
        row.textContent = message;
        list.append(row);
      }
      alert.append(heading);
      if (input.length) alert.append(list);
      this.#root.replaceChildren(alert);
      return;
    }
    if (replace) this.#clearView();
    this.#piece = input;
    this.#locale = input.locale;
    this.#number = new Intl.NumberFormat(input.locale);
    this.#themeDirty = true;
    this.#controlsDirty = true;
  }

  #mountView(storyboard: boolean): void {
    this.#storyboard = storyboard;
    this.#clearStages();
    this.#clock = undefined;
    this.#lastScene = -1;
    this.#initialCue = !storyboard;
    this.#themeDirty = true;
    this.#controlsDirty = true;
    this.#storyDirty = true;
    const doc = this.host.ownerDocument;
    const layers = element(doc, 'div', { class: storyboard ? 'storyboard' : 'scene-layers' });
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
    const title = this.#piece?.title;
    const container =
      title === undefined ? this.#root : element(doc, 'section', { 'aria-label': title });
    const fitStatus = element(doc, 'div', { class: 'fit-warnings', role: 'status' });
    this.#view = { layers, caption, controls, fontProbes, fitStatus };
    if (container !== this.#root) {
      const header = element(doc, 'header', { class: 'piece-header' });
      const name = element(doc, 'strong', {});
      name.textContent = title ?? '';
      header.append(name);
      if (!storyboard) {
        const position = element(doc, 'span', {
          'aria-live': 'polite',
          'aria-atomic': 'true',
          part: 'scene-position',
        });
        this.#view.position = position;
        header.append(position);
      }
      container.append(header);
      this.#root.replaceChildren(container);
    } else container.replaceChildren();
    container.append(layers);
    if (!storyboard) {
      container.append(caption, controls);
      layers.addEventListener('click', () => {
        if (this.#props.controls) this.#toggle();
      });
    }
    container.append(fitStatus, fontClip);
    this.#watchFont(fontProbes);
  }

  #svg(): SVGSVGElement {
    const svg = this.host.ownerDocument.createElementNS(namespace, 'svg');
    svg.classList.add('stage');
    svg.setAttribute('part', 'stage');
    svg.setAttribute('role', 'img');
    return svg;
  }

  #build(): void {
    const view = this.#view;
    const piece = this.#piece;
    const first = piece?.scenes[0];
    if (!view || !piece || !first) return;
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
    if (!this.#storyboard) {
      const isPiece = piece.title !== undefined;
      const rawFade = setting('transition', 'motion-narrative-transition');
      const duration = Number.parseFloat(rawFade);
      const fade = rawFade.endsWith('ms') ? duration / 1000 : duration;
      const timingKey = JSON.stringify([timing.hold, fade]);
      if (isPiece && (!this.#timeline || this.#timingKey !== timingKey)) {
        this.#timeline = explainerTimeline(
          piece.scenes.map(({ definition, scene }) => ({
            descriptor: definition.descriptor,
            scene,
          })),
          timing.hold,
          fade >= 0 && fade <= 10 ? fade : 0.45,
        );
        this.#timingKey = timingKey;
        this.#controlsDirty = true;
      }
      const schedule =
        this.#timeline?.schedule ??
        this.#schedule ??
        sceneSchedule(first.definition.descriptor, first.scene.data);
      this.#schedule = schedule;
      const clockTiming = isPiece ? { tempo: timing.tempo, hold: 0 } : timing;
      if (!this.#clock) {
        this.#clock = new PlayerClock(schedule, clockTiming);
        if (this.#props.autoplay) this.#clock.play();
      } else this.#clock.configure(clockTiming, schedule);
      if (this.#controlsDirty) this.#makeControls(view, schedule);
    }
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
    if (!this.#makeStage || buildKey !== this.#buildKey || this.#fontDirty) {
      this.#fitWarnings.clear();
      this.#fitDirty = true;
      this.#makeStage = (svg, entry) => {
        const { definition, scene } = entry;
        const fit = sceneTextFit(definition.descriptor, scene.data);
        this.#fitWarnings.set(entry, fit.warnings);
        return new Stage(svg, definition, scene.data, {
          locale: this.#locale,
          direction,
          fontScale,
          radiusScale,
          markRadiusScale,
          rise,
          dim,
          contrastLimit: sceneContrastLimit(svg, () => sceneMoreContrast(this.host)),
          labelSize,
          detailSize,
          labelWeight,
          noteWeight,
          ease: sceneEase(easing),
          measureText: textMeasurer(svg, direction),
          textFit: {
            report: (text) => {
              if (fit.report(text)) this.#fitDirty = true;
            },
          },
        });
      };
      for (const [index, paint] of this.#stages) {
        const entry = piece.scenes[index];
        if (!entry) continue;
        paint.stage.dispose();
        paint.stage = this.#makeStage(paint.svg, entry);
        paint.time = -1;
      }
      this.#storyDirty = true;
      this.#buildKey = buildKey;
      this.#fontWidths = view.fontProbes.map((probe) => probe.offsetWidth);
    }
    if (this.#controlsDirty) this.#storyDirty = true;
    this.#themeDirty = false;
    this.#fontDirty = false;
    this.#controlsDirty = false;
  }

  #makeControls(view: SceneView, schedule: Schedule): void {
    const doc = this.host.ownerDocument;
    view.controls.replaceChildren();
    view.controls.hidden = !this.#props.controls;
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
    const stepButtons = schedule.steps.map((_, index) =>
      button(this.#props.stepLabel.replace('{step}', this.#number.format(index + 1)), () => {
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

  #numberedScene(index: number, count: number): string {
    return (this.#props.sceneLabel ?? '')
      .replaceAll('{scene}', this.#number.format(index + 1))
      .replaceAll('{total}', this.#number.format(count));
  }

  #showStoryboard(): void {
    const view = this.#view;
    const piece = this.#piece;
    if (!view || !piece || !this.#makeStage || !this.#storyDirty) return;
    this.#storyDirty = false;
    const doc = this.host.ownerDocument;
    this.#disposeStory();
    view.layers.replaceChildren();
    piece.scenes.forEach((entry, index) => {
      const group = piece.title === undefined ? view.layers : element(doc, 'section', {});
      if (group !== view.layers) {
        const position = element(doc, 'div', { part: 'scene-position' });
        position.textContent = this.#numberedScene(index, piece.scenes.length);
        group.setAttribute('aria-label', position.textContent);
        group.append(position);
        view.layers.append(group);
      }
      storyboardFrames(entry.definition, entry.scene.data, entry.scene.say).forEach(
        ({ time, say }, step) => {
          const figure = element(doc, 'figure', { class: 'storyboard-frame', part: 'frame' });
          const svg = this.#svg();
          svg.setAttribute(
            'aria-label',
            this.#props.stepLabel.replace('{step}', this.#number.format(step + 1)),
          );
          const caption = element(doc, 'figcaption', { class: 'caption', part: 'caption' });
          caption.textContent = say;
          figure.append(svg, caption);
          group.append(figure);
          const stage = this.#makeStage?.(svg, entry);
          if (!stage) return;
          stage.render(time);
          this.#storyStages.push(stage);
        },
      );
    });
  }

  #showFitWarnings(): void {
    const view = this.#view;
    const piece = this.#piece;
    if (!view || !piece || !this.#fitDirty) return;
    this.#fitDirty = false;
    const messages = piece.scenes.flatMap((entry, index) => {
      const warnings = this.#fitWarnings.get(entry);
      const prefix = piece.title === undefined ? '' : `scenes[${String(index)}].`;
      return [...(warnings?.values() ?? [])].map(
        (warning) => prefix + sceneTextWarningMessage(warning),
      );
    });
    const text = messages.join('\n');
    if (view.fitStatus.textContent !== text) view.fitStatus.textContent = text;
  }

  #paintStage(index: number, time: number, outgoing: boolean, progress: number): void {
    const view = this.#view;
    const entry = this.#piece?.scenes[index];
    if (!view || !entry || !this.#makeStage) return;
    let paint = this.#stages.get(index);
    if (!paint) {
      const svg = this.#svg();
      if (outgoing) view.layers.prepend(svg);
      else view.layers.append(svg);
      paint = { svg, stage: this.#makeStage(svg, entry), time: -1 };
      this.#stages.set(index, paint);
    }
    const { svg, stage } = paint;
    svg.toggleAttribute('data-outgoing', outgoing);
    if (outgoing) svg.setAttribute('aria-hidden', 'true');
    else svg.removeAttribute('aria-hidden');
    const label = this.#props.stageLabel;
    const fallback = label === undefined || (label === '' && this.#piece?.title !== undefined);
    svg.setAttribute('aria-label', fallback ? entry.definition.descriptor.name : label);
    if (!outgoing && svg !== view.layers.lastElementChild) view.layers.append(svg);
    svg.toggleAttribute('data-playable', this.#props.controls);
    // Keep an opaque outgoing layer underneath the incoming layer. Compositing
    // the incoming layer at progress gives a complementary mix over the stage.
    const opacity = String(progress);
    if (svg.style.opacity !== opacity) svg.style.opacity = opacity;
    if (time !== paint.time) {
      stage.render(time);
      paint.time = time;
    }
  }

  #paint(time: number, index: number): number {
    const view = this.#view;
    const piece = this.#piece;
    const schedule = this.#schedule;
    if (!view || !piece || !schedule) return 0;
    const sample = this.#timeline?.sample(time) ?? { scene: 0, time, progress: 1 };
    const interval = this.#timeline?.scenes[sample.scene];
    const localIndex = index - (interval?.firstStep ?? 0);
    const holdFrame = this.#reduced || this.#clock?.poster;
    const frame = holdFrame ? stepEnd(interval?.schedule ?? schedule, localIndex) : sample.time;
    const outgoing = !this.#reduced && sample.progress < 1 ? sample.scene - 1 : -1;
    for (const [key, { stage, svg }] of this.#stages) {
      if (key === sample.scene || key === outgoing) continue;
      stage.dispose();
      svg.remove();
      this.#stages.delete(key);
    }
    const previous = this.#timeline?.scenes[outgoing];
    if (previous) this.#paintStage(outgoing, previous.duration, true, 1);
    this.#paintStage(sample.scene, frame, false, previous ? sample.progress : 1);
    const say = piece.scenes[sample.scene]?.scene.say[localIndex] ?? '';
    if (view.caption.textContent !== say) view.caption.textContent = say;
    if (view.position) {
      const position = this.#numberedScene(sample.scene, piece.scenes.length);
      if (view.position.textContent !== position) view.position.textContent = position;
    }
    view.stepButtons?.forEach((button, step) => {
      if (step === index) button.setAttribute('aria-current', 'step');
      else button.removeAttribute('aria-current');
    });
    if (view.timeline) {
      view.timeline.valueAsNumber = time;
      const progress = view.timeline.valueAsNumber / schedule.duration;
      view.timeline.style.setProperty('--_timeline-progress', `${String(progress * 100)}%`);
    }
    return sample.scene;
  }

  #isCurrent(clock: PlayerClock, revision: number): boolean {
    return clock === this.#clock && revision === this.#revision;
  }

  #present(steps: readonly number[]): void {
    const clock = this.#clock;
    if (!clock) return;
    const revision = this.#revision;
    const { time, index, playing } = clock.frame();
    this.#view?.setPlaying?.(playing);
    const announce = (scene: number) => {
      if (this.#lastScene === scene) return;
      this.#lastScene = scene;
      const type = this.#piece?.scenes[scene]?.scene.type;
      if (type !== undefined) this.#events.scene?.({ index: scene, type });
    };
    for (const entered of steps) {
      const scene = this.#paint(
        entered === index ? time : (this.#schedule?.steps[entered]?.[0] ?? time),
        entered,
      );
      announce(scene);
      if (!this.#isCurrent(clock, revision)) return;
      const firstStep = this.#timeline?.scenes[scene]?.firstStep ?? 0;
      const localIndex = entered - firstStep;
      this.#events.step({
        index: localIndex,
        say: this.#piece?.scenes[scene]?.scene.say[localIndex] ?? '',
      });
      if (!this.#isCurrent(clock, revision)) return;
    }
    if (steps.at(-1) !== index) announce(this.#paint(time, index));
    this.#showFitWarnings();
  }
}
