import { expectFocusRing } from '../../../browser-tests/design-rules';
import { markBrowserNotApplicable } from '../../../browser-tests/suite-applicability';
// @spec:125-ki-audio
import tokensCss from '@kimen/tokens/css?raw';
import material3Css from '@kimen/tokens/css/material3?raw';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { commands, page, server, userEvent } from 'vitest/browser';
import { simulateRecording } from '../../../browser-tests/audio-recording';
import { expectAccessible, parkPointer } from '../../../browser-tests/axe';
import { defineCustomElement } from '../../../dist/components/ki-audio.js';

const browser = commands as unknown as {
  ariaSnapshot: (selector: string) => Promise<string>;
  emulateColorScheme: (scheme: 'light' | 'dark' | null) => Promise<void>;
  emulateForcedColors: (value: 'active' | 'none' | null) => Promise<void>;
  emulateReducedMotion: (value: 'reduce' | 'no-preference' | null) => Promise<void>;
  followScriptFreeLink: (kind: 'transcript') => Promise<{ registered: boolean }>;
};
const styles = document.createElement('style');
const fixture = document.createElement('main');

beforeAll(() => {
  defineCustomElement();
  styles.textContent = `${tokensCss}\n${material3Css}`;
  document.head.append(styles);
  document.body.append(fixture);
});

afterEach(async () => {
  fixture.replaceChildren();
  await parkPointer();
});

afterAll(() => {
  fixture.remove();
  styles.remove();
});

function required<T>(value: T | undefined | null): T {
  if (value == null) throw new Error('Expected the audio fixture to be rendered');
  return value;
}

async function mount(attributes: Record<string, string> = {}): Promise<HTMLElement> {
  const host = document.createElement('ki-audio');
  host.setAttribute('title', 'Interview');
  for (const [name, value] of Object.entries(attributes)) {
    host.setAttribute(name, value);
  }
  fixture.append(host);
  await expect.element(page.getByRole('group', { name: 'Interview' })).toBeVisible();
  return host;
}

function part(host: HTMLElement, name: string): HTMLElement {
  return required(host.shadowRoot?.querySelector<HTMLElement>(`[part~="${name}"]`));
}

const playButton = () => page.getByRole('button', { name: 'Play', exact: true });
const pauseButton = () => page.getByRole('button', { name: 'Pause', exact: true });
const seek = () => page.getByRole('slider', { name: 'Seek' });
const speedControl = () => page.getByRole('combobox', { name: 'Playback speed' });

// Design-system review 2026-11-20, item 4, as amended on 2026-11-29: the mute
// control is a neutral (quaternary) button beside the primary play button, and
// the speed control rests in the select's ink. The accent stays on selection,
// links and focus.
it.each(['light', 'dark'] as const)(
  'S13 rests the speed control in the select ink and the mute control in the quaternary neutral ink in %s',
  async (scheme) => {
    await browser.emulateColorScheme(scheme);
    await browser.emulateReducedMotion('reduce');
    try {
      const { host } = await mountRecording();
      const probe = document.createElement('span');
      fixture.append(probe);
      const ink = (value: string) => {
        probe.style.color = value;
        return getComputedStyle(probe).color;
      };
      const select = ink('var(--ki-select-rest-fg)');
      const neutral = ink('var(--ki-button-quaternary-neutral-rest-fg)');
      const accent = ink('var(--ki-button-ghost-neutral-rest-fg)');
      probe.remove();
      expect(select).not.toBe(neutral);

      const speed = part(host, 'speed') as HTMLSelectElement;
      const mute = part(host, 'mute') as HTMLButtonElement;
      expect(speed.disabled).toBe(false);
      expect(mute.disabled).toBe(false);
      expect(getComputedStyle(speed).color, 'speed').toBe(select);
      expect(getComputedStyle(mute).color, 'mute').toBe(neutral);
      for (const control of [speed, mute]) {
        expect(getComputedStyle(control).color).not.toBe(accent);
      }
      expect(getComputedStyle(speed).backgroundColor).not.toBe(
        getComputedStyle(part(host, 'play')).backgroundColor,
      );
    } finally {
      await browser.emulateReducedMotion(null);
      await browser.emulateColorScheme(null);
    }
  },
);

function seekInput(host: HTMLElement): HTMLInputElement {
  return required(host.shadowRoot?.querySelector<HTMLInputElement>('input[part~="seek"]'));
}

async function mountRecording({
  currentTime = 0,
  duration = 725,
  attributes = {},
}: {
  currentTime?: number;
  duration?: number;
  attributes?: Record<string, string>;
} = {}) {
  const host = await mount(attributes);
  const findAudio = () => host.shadowRoot?.querySelector('audio');
  await expect.poll(findAudio).toBeInstanceOf(HTMLAudioElement);
  const media = required(findAudio());
  const recording = simulateRecording(media, duration);
  host.setAttribute('src', '/ep4.mp3');
  await expect.poll(() => media.getAttribute('src')).toBe('/ep4.mp3');
  recording.setMetadataLoaded(true);
  media.currentTime = currentTime;
  await expect.element(playButton()).toBeEnabled();
  await expect.element(seek()).toHaveAttribute('max', String(duration));
  await expect.element(seek()).toBeEnabled();
  return { host, media, ...recording };
}

it('S1 stays paused until Play is activated and forwards one play event', async () => {
  const { host, media, play } = await mountRecording({ attributes: { autoplay: '' } });
  const event = vi.fn();
  host.addEventListener('play', event);
  expect(media.autoplay).toBe(false);
  expect(play).toHaveBeenCalledTimes(0);

  await playButton().click();

  await expect.element(pauseButton()).toBeVisible();
  expect(media.paused).toBe(false);
  expect(play).toHaveBeenCalledTimes(1);
  expect(event).toHaveBeenCalledTimes(1);
});

it('plays and pauses the local recording through the native media element', async () => {
  const source = new URL('./fixtures/three-tones.wav', import.meta.url).href;
  const host = await mount({ src: source });
  const findAudio = () => host.shadowRoot?.querySelector('audio');
  await expect.poll(findAudio).toBeInstanceOf(HTMLAudioElement);
  const media = required(findAudio());
  const play = vi.fn();
  const pause = vi.fn();
  host.addEventListener('play', play);
  host.addEventListener('pause', pause);
  await expect.poll(() => media.duration).toBeCloseTo(5);
  expect(media.paused).toBe(true);

  await playButton().click();

  await expect.element(pauseButton()).toBeVisible();
  await expect.poll(() => media.currentTime).toBeGreaterThan(0);
  expect(play).toHaveBeenCalledTimes(1);
  expect(media.paused).toBe(false);

  await pauseButton().click();

  await expect.element(playButton()).toBeVisible();
  expect(pause).toHaveBeenCalledTimes(1);
  expect(media.paused).toBe(true);
});

it('S2 chooses a playback speed and keeps focus on the native control', async () => {
  const { host, media } = await mountRecording();
  const speed = required(
    host.shadowRoot?.querySelector<HTMLSelectElement>('select[part~="speed"]'),
  );
  seekInput(host).focus();
  await userEvent.tab();
  expect(host.shadowRoot?.activeElement).toBe(speed);
  await expect.element(speedControl()).toHaveValue('1');
  expect(speed.selectedOptions[0]?.text).toBe('1×');

  await speedControl().selectOptions('1.5');

  await expect.poll(() => media.playbackRate).toBe(1.5);
  await expect.element(speedControl()).toHaveValue('1.5');
  expect(speed.selectedOptions[0]?.text).toBe('1.5×');
  expect(host.shadowRoot?.activeElement).toBe(speed);
});

it.each([
  {
    source: 'attribute',
    rate: '0.5',
    clear: (host: HTMLElement) => {
      host.removeAttribute('rates');
    },
  },
  {
    source: 'property',
    rate: '1.5',
    clear: (host: HTMLElement) => {
      Object.assign(host, { rates: undefined });
    },
  },
])(
  'restores normal speed and the default choices when custom rates are removed through the $source',
  async ({ rate, clear }) => {
    const { host, media } = await mountRecording({ attributes: { rates: `${rate},1` } });
    const speed = required(
      host.shadowRoot?.querySelector<HTMLSelectElement>('select[part~="speed"]'),
    );
    await speedControl().selectOptions(rate);
    await expect.poll(() => media.playbackRate).toBe(Number(rate));

    clear(host);

    await expect.poll(() => media.playbackRate).toBe(1);
    await expect.element(speedControl()).toHaveValue('1');
    expect(Array.from(speed.options, (option) => option.text)).toEqual([
      '0.75×',
      '1×',
      '1.25×',
      '1.5×',
      '2×',
    ]);
  },
);

it('S3 toggles the native muted state and names the next action', async () => {
  const { media } = await mountRecording();
  const mute = page.getByRole('button', { name: 'Mute', exact: true });
  const unmute = page.getByRole('button', { name: 'Unmute', exact: true });

  await mute.click();

  await expect.element(unmute).toBeVisible();
  expect(media.muted).toBe(true);

  await unmute.click();

  await expect.element(mute).toBeVisible();
  expect(media.muted).toBe(false);
});

it('S4 pauses on Space while Seek keeps focus and forwards one pause event', async () => {
  const { host, media, pause } = await mountRecording();
  const event = vi.fn();
  host.addEventListener('pause', event);
  await playButton().click();
  await expect.element(pauseButton()).toBeVisible();
  const input = seekInput(host);
  input.focus();

  await userEvent.keyboard(' ');

  await expect.element(playButton()).toBeVisible();
  expect(media.paused).toBe(true);
  expect(pause).toHaveBeenCalledTimes(1);
  expect(event).toHaveBeenCalledTimes(1);
  expect(host.shadowRoot?.activeElement).toBe(input);
});

it('S5 seeks five seconds in each direction without leaving Seek', async () => {
  const { host, media } = await mountRecording({ currentTime: 84 });
  const input = seekInput(host);
  input.focus();

  await userEvent.keyboard('{ArrowRight}');
  await expect.poll(() => input.valueAsNumber).toBe(89);
  expect(media.currentTime).toBe(89);

  await userEvent.keyboard('{ArrowLeft}');
  await expect.poll(() => input.valueAsNumber).toBe(84);
  expect(media.currentTime).toBe(84);
  expect(host.shadowRoot?.activeElement).toBe(input);
});

it.each([
  ['ArrowLeft', 2, 0],
  ['ArrowRight', 723, 725],
] as const)('S5 clamps %s at the edge of the available timeline', async (key, start, expected) => {
  const { host, media } = await mountRecording({ currentTime: start });
  seekInput(host).focus();

  await userEvent.keyboard(`{${key}}`);

  await expect.poll(() => media.currentTime).toBe(expected);
});

it('S6 exposes the named group and seek time with no axe findings', async () => {
  const { host } = await mountRecording({ currentTime: 84 });
  const group = page.getByRole('group', { name: 'Interview' });
  const groupSeek = group.getByRole('slider', { name: 'Seek' });

  const play = playButton().element() as HTMLButtonElement;
  play.focus();
  await userEvent.tab();

  const input = seekInput(host);
  expect(host.shadowRoot?.activeElement).toBe(input);
  expectFocusRing(input);
  await expect.element(groupSeek).toHaveAttribute('aria-valuetext', '1:24 of 12:05');
  await expect.element(group.getByText('1:24', { exact: true })).toBeVisible();
  await expect.element(group.getByText('12:05', { exact: true })).toBeVisible();
  await expectAccessible(fixture);
});

it('S7 repaints the player when the page overrides the onmars card background', async () => {
  const host = await mount();
  const player = part(host, 'player');
  const background = () => getComputedStyle(player).backgroundColor;
  expect(background()).not.toBe('rgb(232, 238, 244)');

  await browser.emulateReducedMotion('reduce');
  try {
    document.documentElement.style.setProperty('--ki-card-bg', 'rgb(232, 238, 244)');
    await expect.poll(background).toBe('rgb(232, 238, 244)');
  } finally {
    document.documentElement.style.removeProperty('--ki-card-bg');
    await browser.emulateReducedMotion('no-preference');
  }
});

it('S9 renders the transcript URL as a named link', async () => {
  await mount({ 'transcript-href': '/ep4/transcript' });
  const transcript = page
    .getByRole('group', { name: 'Interview' })
    .getByRole('link', { name: 'Read the transcript' });

  await expect.element(transcript).toHaveAttribute('href', '/ep4/transcript');
  await expect.element(transcript).toBeVisible();
});

it('S14 follows the authored transcript with JavaScript disabled', async () => {
  expect(await browser.followScriptFreeLink('transcript')).toMatchObject({ registered: false });
});

it('S15 exposes only the authored transcript link with its own name and destination', async () => {
  fixture.innerHTML = `<ki-audio title="Interview" transcript-href="#wrong">
    <a slot="transcript" href="#interview" rel="help">Interview transcript</a>
  </ki-audio><section id="interview">Interview transcript text</section>`;
  const host = required(fixture.querySelector('ki-audio'));
  const native = required(host.querySelector('a'));
  await expect.poll(() => native.assignedSlot?.name).toBe('transcript');
  expect(native.assignedSlot?.getRootNode()).toBe(host.shadowRoot);
  expect(host.shadowRoot?.querySelector('a')).toBeNull();
  expect(native.rel).toBe('help');
  const tree = await browser.ariaSnapshot('ki-audio');
  expect(tree.match(/^\s*- link\b/gmu)).toHaveLength(1);
  expect(tree).toMatch(/- group "Interview":[\s\S]*- link "Interview transcript"/u);
  const link = page.getByRole('link', { name: 'Interview transcript', exact: true });
  await expect.element(link).toHaveAttribute('href', '#interview');
  const url = location.href;
  try {
    await link.click();
    await expect.poll(() => location.hash).toBe('#interview');
  } finally {
    history.replaceState(history.state, '', url);
  }
});

const transcriptTab =
  server.browser === 'webkit' && server.platform === 'darwin' ? '{Alt>}{Tab}{/Alt}' : '{Tab}';

it('S16 gives the authored transcript exactly one keyboard stop', async () => {
  fixture.innerHTML = `<input aria-label="Before transcript">
    <ki-audio transcript-href="#wrong"><a slot="transcript" href="#interview">Transcript</a></ki-audio>
    <input aria-label="After transcript">`;
  const native = required(fixture.querySelector('ki-audio > a'));
  await expect.poll(() => native.assignedSlot?.name).toBe('transcript');
  fixture.querySelector('input')?.focus();
  await userEvent.keyboard(transcriptTab);
  expect(document.activeElement).toBe(native);
  expect(native.matches(':focus-visible')).toBe(true);
  await userEvent.keyboard(transcriptTab);
  expect(document.activeElement).toBe(fixture.querySelector('[aria-label="After transcript"]'));
});

function transcriptPaint(link: HTMLElement) {
  const style = getComputedStyle(link);
  return {
    color: style.color,
    fontSize: style.fontSize,
    lineHeight: style.lineHeight,
    underline: style.textDecorationLine,
    thickness: style.textDecorationThickness,
    offset: style.textUnderlineOffset,
    targetHeight: link.getBoundingClientRect().height,
    minInlineSize: style.minInlineSize,
    outline: style.outlineStyle,
    outlineColor: style.outlineColor,
    outlineWidth: style.outlineWidth,
    outlineOffset: style.outlineOffset,
    shadow: style.boxShadow,
  };
}

it.each(['onmars', 'material3'])(
  'S17 paints the authored and generated transcript links alike in %s',
  async (theme) => {
    await browser.emulateReducedMotion('reduce');
    try {
      fixture.innerHTML = `<div data-ki-theme="${theme}">
        <input aria-label="Start">
        <ki-audio transcript-href="#interview"></ki-audio>
        <ki-audio><a slot="transcript" href="#interview">Read the transcript</a></ki-audio>
      </div>`;
      const native = required(fixture.querySelector<HTMLAnchorElement>('ki-audio > a'));
      await expect.poll(() => native.assignedSlot?.name).toBe('transcript');
      const host = required(fixture.querySelector<HTMLElement>('ki-audio[transcript-href]'));
      const generated = part(host, 'transcript');
      fixture.querySelector('input')?.focus();
      await userEvent.keyboard(transcriptTab);
      expect(host.shadowRoot?.activeElement).toBe(generated);
      const focused = transcriptPaint(generated);
      expect(focused.outline).toBe('solid');
      expect(focused.shadow).not.toBe('none');
      expect(focused.underline).toBe('underline');
      expect(focused.targetHeight).toBeGreaterThanOrEqual(24);
      await userEvent.keyboard(transcriptTab);
      expect(document.activeElement).toBe(native);
      expect(transcriptPaint(native)).toEqual(focused);
    } finally {
      await browser.emulateReducedMotion(null);
    }
  },
);

it('S18 restores the attribute link when the authored transcript loses its destination', async () => {
  const host = await mount({ 'transcript-href': '#fallback' });
  const native = document.createElement('a');
  native.slot = 'transcript';
  native.href = '#interview';
  native.textContent = 'Interview transcript';
  host.append(native);
  await expect.poll(() => native.assignedSlot?.name).toBe('transcript');
  expect(host.shadowRoot?.querySelector('a')).toBeNull();
  native.removeAttribute('href');
  const generated = page.getByRole('link', { name: 'Read the transcript' });
  await expect.element(generated).toHaveAttribute('href', '#fallback');
  expect(native.assignedSlot).toBeNull();
  native.href = '#interview';
  await expect.poll(() => native.assignedSlot?.name).toBe('transcript');
  native.removeAttribute('slot');
  await expect.element(generated).toHaveAttribute('href', '#fallback');
  expect(native.assignedSlot).toBeNull();
});

it('S10 forwards playback updates and restores Play at the end', async () => {
  const { host, media, finish } = await mountRecording({ currentTime: 722 });
  const update = vi.fn();
  const ended = vi.fn();
  host.addEventListener('timeupdate', update);
  host.addEventListener('ended', ended);
  await playButton().click();
  await expect.element(pauseButton()).toBeVisible();
  media.currentTime = 724;
  await expect.element(seek()).toHaveAttribute('aria-valuetext', '12:04 of 12:05');

  finish();

  await expect.element(playButton()).toBeVisible();
  await expect.element(seek()).toHaveAttribute('aria-valuetext', '12:05 of 12:05');
  expect(update).toHaveBeenCalledTimes(2);
  expect(ended).toHaveBeenCalledTimes(1);
});

it('S11 rejects a non-HTTP source and omits an unsafe transcript link', async () => {
  const host = await mount({
    src: 'data:audio/wav,invalid',
    'transcript-href': 'javascript:void(0)',
  });

  expect(host.shadowRoot?.querySelector('audio[src]')).toBeNull();
  await expect.element(playButton()).toBeDisabled();
  await expect
    .element(page.getByRole('link', { name: 'Read the transcript' }))
    .not.toBeInTheDocument();
});

it('clears the old timeline when the source is removed', async () => {
  const { host, media } = await mountRecording({ currentTime: 84 });
  await expect.element(seek()).toHaveAttribute('aria-valuetext', '1:24 of 12:05');

  host.removeAttribute('src');

  await expect.element(playButton()).toBeDisabled();
  await expect.element(seek()).toBeDisabled();
  expect(seekInput(host).valueAsNumber).toBe(0);
  expect(media.getAttribute('src')).toBeNull();
  expect(part(host, 'time').textContent).not.toMatch(/12:05|1:24/u);
});

it('seeks to the point selected on the track', async () => {
  const { media } = await mountRecording({ duration: 120 });

  await seek().click();

  await expect.poll(() => Math.abs(media.currentTime - 60)).toBeLessThan(2);
});

it('mirrors control placement and timeline navigation in RTL', async () => {
  const { host, media } = await mountRecording({ currentTime: 84, attributes: { dir: 'rtl' } });
  const mute = page.getByRole('button', { name: 'Mute', exact: true });
  await expect.element(mute).toBeVisible();
  expect(playButton().element().getBoundingClientRect().left).toBeGreaterThan(
    mute.element().getBoundingClientRect().right,
  );
  const track = part(host, 'track').getBoundingClientRect();
  const progress = part(host, 'progress').getBoundingClientRect();
  expect(progress.width).toBeGreaterThan(0);
  expect(progress.left).toBeGreaterThan(track.left + track.width / 2);
  expect(Math.abs(progress.right - track.right)).toBeLessThan(1);
  seekInput(host).focus();

  await userEvent.keyboard('{ArrowLeft}');

  await expect.poll(() => media.currentTime).toBe(89);
});

it('keeps a visible edge and distinguishable seek progress with forced colors', async (context) => {
  await browser.emulateForcedColors('active');
  try {
    fixture.style.backgroundColor = 'rgb(1, 2, 3)';
    const paletteApplies = () =>
      matchMedia('(forced-colors: active)').matches &&
      getComputedStyle(fixture).backgroundColor !== 'rgb(1, 2, 3)';
    if (navigator.userAgent.includes('Chrome/')) {
      await expect.poll(paletteApplies).toBe(true);
    } else if (!paletteApplies()) {
      markBrowserNotApplicable(context, 'forced-palette');
    }
    const { host } = await mountRecording({ currentTime: 84 });
    const player = getComputedStyle(part(host, 'player'));
    const track = getComputedStyle(part(host, 'track'));
    const fill = getComputedStyle(part(host, 'progress'));
    expect(Number.parseFloat(player.borderBlockStartWidth)).toBeGreaterThan(0);
    expect(player.borderBlockStartColor).not.toBe(player.backgroundColor);
    expect(track.backgroundColor).not.toBe(fill.backgroundColor);
  } finally {
    fixture.style.removeProperty('background-color');
    await browser.emulateForcedColors(null);
  }
});

it('shows the updated seek time immediately under reduced motion', async () => {
  await browser.emulateReducedMotion('reduce');
  try {
    await expect.poll(() => matchMedia('(prefers-reduced-motion: reduce)').matches).toBe(true);
    const { host, media } = await mountRecording();

    media.currentTime = 84;

    await expect.element(seek()).toHaveAttribute('aria-valuetext', '1:24 of 12:05');
    expect(part(host, 'player').getAnimations({ subtree: true })).toEqual([]);
  } finally {
    await browser.emulateReducedMotion(null);
  }
});

it('S12 paints the configured speed selector border', async () => {
  await browser.emulateReducedMotion('reduce');
  try {
    const { host } = await mountRecording();
    host.style.setProperty('--ki-audio-speed-border', 'rgb(24, 58, 82)');
    const style = getComputedStyle(speedControl().element());
    expect(style.borderBlockStartColor).toBe('rgb(24, 58, 82)');
    expect(Number.parseFloat(style.borderBlockStartWidth)).toBeGreaterThan(0);
  } finally {
    await browser.emulateReducedMotion('no-preference');
  }
});

it('settles a queued seek when its replacement source is removed', async () => {
  const { host } = await mountRecording();
  const audio = host as HTMLKiAudioElement;
  audio.src = '/replacement.mp3';
  const queued = audio.seek(10);
  audio.removeAttribute('src');
  await queued;
  expect(await audio.getCurrentTime()).toBe(0);
  await expect.element(seek()).toBeDisabled();
});

it('reduces the play height in compact density and keeps a keyboard focus glow', async () => {
  const { host } = await mountRecording();
  const control = part(host, 'play');
  expect(control.getBoundingClientRect().height).toBe(40);
  host.setAttribute('data-ki-density', 'compact');
  expect(control.getBoundingClientRect().height).toBe(32);
  await userEvent.keyboard('{Tab}');
  control.focus();
  expectFocusRing(control);
});

it('paints the seek thumb with the 6px onmars slider corners', async () => {
  const { host } = await mountRecording({ currentTime: 180 });
  const input = seekInput(host);
  const screenshot = () => page.screenshot({ element: input, save: false });
  const before = await screenshot();
  const override = document.createElement('style');
  // The component's own sheet is adopted, so it follows any <style> in the
  // shadow root: the probe needs !important to take effect.
  const paint = (radius: string) => {
    override.textContent = `
      .seek::-webkit-slider-thumb { border-radius: ${radius} !important; }
      .seek::-moz-range-thumb { border-radius: ${radius} !important; }
    `;
    return screenshot();
  };
  host.shadowRoot?.append(override);
  expect(before === (await paint('6px')), 'seek thumb with 6px corners').toBe(true);
  expect(before === (await paint('50%')), 'seek thumb with circular corners').toBe(false);
});

it('draws the speed picker with the chevron of ki-select, not the native arrow', async () => {
  const host = await mount({ src: '/missing.mp3' });
  const speed = () => host.shadowRoot?.querySelector<HTMLSelectElement>('[part="speed"]');
  await expect.poll(speed).toBeTruthy();
  const select = found(speed());
  expect(getComputedStyle(select).appearance).toBe('none');
  const chevron = found(host.shadowRoot?.querySelector<HTMLElement>('.speed-chevron'));
  const box = select.getBoundingClientRect();
  const mark = chevron.getBoundingClientRect();
  expect(mark.width).toBeGreaterThan(0);
  expect(mark.right).toBeLessThanOrEqual(box.right);
  expect(mark.left).toBeGreaterThan(box.left);
  expect(getComputedStyle(chevron).pointerEvents).toBe('none');
});

/** The value a query found; a missing element fails the test. */
function found<T>(value: T | null | undefined): T {
  if (value == null) throw new Error('Expected the element to be rendered');
  return value;
}
