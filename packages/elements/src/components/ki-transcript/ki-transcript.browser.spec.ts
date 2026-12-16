// @spec:228-ki-transcript
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { simulateRecording } from '../../../browser-tests/audio-recording';
import { expectAccessible } from '../../../browser-tests/axe';
import material3Css from '@kimen/tokens/css/material3?raw';
import { contrast, over, parseColor, surfaceOf } from '../../../browser-tests/modes';
import { expectTokenPaint } from '../../../browser-tests/token-paint';
import { defineCustomElement } from '../../../dist/components/ki-transcript.js';
import { defineCustomElement as defineVideo } from '../../../dist/components/ki-video.js';
import { defineCustomElement as defineAudio } from '../../../dist/components/ki-audio.js';

const styles = document.createElement('style');
const fixture = document.createElement('main');

beforeAll(() => {
  defineCustomElement();
  defineVideo();
  defineAudio();
  styles.textContent = `${tokensCss}\n${material3Css}`;
  document.head.append(styles);
  document.body.append(fixture);
});

afterEach(() => {
  fixture.replaceChildren();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

afterAll(() => {
  fixture.remove();
  styles.remove();
});

function mount({ inline = true } = {}) {
  const video = document.createElement('ki-video');
  video.id = 'recording';
  video.label = 'Play recording';
  const media = document.createElement('video');
  const captions = document.createElement('track');
  captions.kind = 'captions';
  captions.srclang = 'en';
  captions.label = 'English';
  captions.src = 'data:text/vtt,WEBVTT';
  media.append(captions);
  video.append(media);
  const transcript = document.createElement('ki-transcript');
  transcript.setAttribute('for', video.id);
  transcript.searchable = true;
  if (inline)
    transcript.segments = [
      { start: 0, end: 4, speaker: 'Ana', text: 'Ready to start?' },
      { start: 4, end: 10, speaker: 'Leo', text: 'Yes, let’s begin.' },
    ];
  fixture.append(video, transcript);
  return { media, transcript };
}

it('S1: follows playback without moving focus', async () => {
  const { media, transcript } = mount();
  const search = page.getByRole('searchbox');
  await expect.element(search).toBeVisible();
  await expect
    .poll(() => transcript.shadowRoot?.querySelector('[aria-current="true"]')?.textContent)
    .toContain('Ana');
  (search.element() as HTMLElement).focus();
  media.currentTime = 5;
  media.dispatchEvent(new Event('timeupdate'));
  await expect
    .poll(() => transcript.shadowRoot?.querySelector('[aria-current="true"]')?.textContent)
    .toContain('Leo');
  expect((search.element().getRootNode() as ShadowRoot).activeElement).toBe(search.element());
});

it('S2: seeks from its keyboard and pointer controls', async () => {
  const { media, transcript } = mount();
  const seek = vi.fn();
  transcript.addEventListener('ki-seek', seek);
  const later = page.getByRole('button', { name: 'Play from 0:04' });
  await expect.element(later).toBeEnabled();
  (later.element() as HTMLElement).focus();
  await userEvent.keyboard('{Enter}');
  expect(seek).toHaveBeenCalledWith(expect.objectContaining({ detail: { time: 4 } }));
  expect(media.currentTime).toBe(4);
  expect(media.paused).toBe(true);
  expect(later.element().matches(':focus')).toBe(true);
  await page.getByRole('button', { name: 'Play from 0:00' }).click();
  expect(media.currentTime).toBe(0);
  expect(media.paused).toBe(true);
});

it('queues a seek for replacement audio and follows cue transitions without pausing playback', async () => {
  const { transcript } = mount();
  transcript.segments = [
    { start: 0, end: 2, speaker: 'Ana', text: 'Ready to start?' },
    { start: 2, end: 5, speaker: 'Leo', text: 'Yes, let’s begin.' },
  ];
  const audio = document.createElement('ki-audio');
  audio.id = 'audio-recording';
  fixture.prepend(audio);
  transcript.setAttribute('for', audio.id);
  await expect
    .poll(() => audio.shadowRoot?.querySelector('audio'))
    .toBeInstanceOf(HTMLAudioElement);
  const media = audio.shadowRoot?.querySelector('audio');
  if (!media) throw new Error('Expected the audio fixture to be rendered');
  const recording = simulateRecording(media, 5);
  const source = new URL('../ki-audio/fixtures/three-tones.wav', import.meta.url);
  audio.src = source.href;
  await expect.poll(() => media.getAttribute('src')).toBe(source.href);
  recording.setMetadataLoaded(true);
  const active = () =>
    transcript.shadowRoot?.querySelector('[aria-current="true"]')?.textContent ?? '';
  await expect.poll(active).toContain('Ana');

  const replacementTime = 2.25;
  source.search = 'replacement';
  recording.setMetadataLoaded(false);
  audio.src = source.href;
  const applied = vi.fn();
  const queued = audio.seek(replacementTime).then(applied);
  await expect.poll(() => media.getAttribute('src')).toBe(source.href);
  expect(applied).not.toHaveBeenCalled();
  expect(await audio.getCurrentTime()).toBe(0);

  recording.setMetadataLoaded(true);
  await queued;
  expect(await audio.getCurrentTime()).toBe(replacementTime);
  await expect.poll(active).toContain('Leo');

  await page.getByRole('button', { name: 'Play', exact: true }).click();
  const pause = page.getByRole('button', { name: 'Pause', exact: true });
  await expect.element(pause).toBeVisible();

  await page.getByRole('button', { name: 'Play from 0:00' }).click();
  await expect.poll(active).toContain('Ana');
  expect(await audio.getCurrentTime()).toBe(0);

  media.currentTime = replacementTime;
  await expect.poll(active).toContain('Leo');
  await expect.element(pause).toBeVisible();
  expect(recording.pause).not.toHaveBeenCalled();
});

it('S3: exposes the current cue, ordered list and named button', async () => {
  const { transcript } = mount();
  await expect.element(page.getByRole('list', { name: 'Transcript' })).toBeVisible();
  await expect.element(page.getByRole('button', { name: 'Play from 0:00' })).toBeVisible();
  await expect
    .poll(() => transcript.shadowRoot?.querySelector('ol > [aria-current="true"]')?.textContent)
    .toContain('Ana');
  const current = transcript.shadowRoot?.querySelectorAll('ol > [aria-current="true"]');
  expect(current).toHaveLength(1);
  expect(current?.[0]?.querySelector('button')?.getAttribute('aria-label')).toBe('Play from 0:00');
  await expectAccessible(fixture);
});

it('S4: matches the speaker when searching at the native typing size', async () => {
  mount();
  const search = page.getByRole('searchbox');
  await search.fill('leo');
  expect(getComputedStyle(search.element()).fontSize).toBe(
    matchMedia('(pointer: coarse)').matches ? '16px' : '13px',
  );
  await expect.element(page.getByText('Leo', { exact: true })).toBeVisible();
  await expect.element(page.getByText('Ana', { exact: true })).not.toBeInTheDocument();
});

it('S5: loads WebVTT with a voice annotation and literal cue text', async () => {
  let resolve!: (response: Response) => void;
  const response = new Promise<Response>((done) => {
    resolve = done;
  });
  const fetchCaptions = vi.spyOn(window, 'fetch').mockReturnValueOnce(response);
  const { transcript, media } = mount({ inline: false });
  transcript.src = '/recording.vtt';
  await expect.element(page.getByRole('status')).toHaveTextContent('Loading transcript');
  expect(fetchCaptions).toHaveBeenCalledWith(
    '/recording.vtt',
    expect.objectContaining({ credentials: 'omit' }),
  );
  resolve(new Response('WEBVTT\n\n00:04.000 --> 00:08.000\n<v Leo><b>Release</b>\n'));
  await expect.element(page.getByText('Leo', { exact: true })).toBeVisible();
  await expect.element(page.getByText('<b>Release</b>', { exact: true })).toBeVisible();
  expect(transcript.shadowRoot?.querySelector('li b')).toBeNull();
  const cue = page.getByRole('button', { name: 'Play from 0:04' });
  await expect.element(cue).toHaveTextContent('0:04');
  await cue.click();
  expect(media.currentTime).toBe(4);
  await expect
    .poll(() => transcript.shadowRoot?.querySelector('[aria-current="true"]')?.textContent)
    .toContain('Release');
});

it('S6: repaints the active cue from its surface token', async () => {
  const { transcript } = mount();
  await expect
    .poll(() => transcript.shadowRoot?.querySelector('[aria-current="true"]'))
    .not.toBeNull();
  expectTokenPaint(transcript, 'cue', '--ki-transcript-current-bg', 'backgroundColor');
});

const emulation = commands as unknown as {
  emulateForcedColors: (mode: 'active' | null) => Promise<void>;
  emulateReducedMotion: (mode: 'reduce' | null) => Promise<void>;
};

it('shows a visible inline-start marker only on the current cue across theme modes', async () => {
  const { media, transcript } = mount();
  const cues = () =>
    Array.from(transcript.shadowRoot?.querySelectorAll<HTMLElement>('[part="cue"]') ?? []);
  await expect.poll(() => cues().length).toBe(2);
  const [first, second] = cues();
  if (!first || !second) throw new Error('Expected two mounted cues');
  await emulation.emulateReducedMotion('reduce');
  try {
    for (const theme of ['onmars', 'material3']) {
      transcript.setAttribute('data-ki-theme', theme);
      for (const scheme of ['light', 'dark']) {
        transcript.setAttribute('data-ki-color-scheme', scheme);
        for (const mode of ['standard', 'more']) {
          transcript.setAttribute('data-ki-contrast', mode);
          for (const direction of ['ltr', 'rtl']) {
            transcript.dir = direction;
            for (const [seconds, current, other] of [
              [0, first, second],
              [5, second, first],
            ] as const) {
              media.currentTime = seconds;
              media.dispatchEvent(new Event('timeupdate'));
              await expect.poll(() => current.getAttribute('aria-current')).toBe('true');
              const paint = getComputedStyle(current);
              const label = [theme, scheme, mode, direction].join(' ');
              expect(Number.parseFloat(paint.borderInlineStartWidth), label).toBeGreaterThan(0);
              expect(paint.borderInlineStartStyle, label).toBe('solid');
              const background = surfaceOf(current);
              const marker = parseColor(paint.borderInlineStartColor);
              expect(contrast(over(marker, background), background), label).toBeGreaterThanOrEqual(
                3,
              );
              expect(Number.parseFloat(getComputedStyle(other).borderInlineStartWidth), label).toBe(
                0,
              );
            }
          }
        }
      }
    }
    await emulation.emulateForcedColors('active');
    expect(getComputedStyle(second).borderInlineStartStyle).toBe('solid');
    expect(
      contrast(parseColor(getComputedStyle(second).borderInlineStartColor), surfaceOf(second)),
    ).toBeGreaterThanOrEqual(3);
  } finally {
    await emulation.emulateForcedColors(null);
    await emulation.emulateReducedMotion(null);
  }
});

it.each(['onmars', 'material3'])(
  'keeps the small input text size in %s transcript search',
  async (theme) => {
    const { transcript } = mount();
    transcript.setAttribute('data-ki-theme', theme);
    const search = page.getByRole('searchbox');
    await search.fill('Ready');
    expect(getComputedStyle(search.element()).fontSize).toBe('12px');
  },
);
