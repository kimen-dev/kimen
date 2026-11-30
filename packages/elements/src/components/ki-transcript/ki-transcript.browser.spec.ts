// @spec:228-ki-transcript
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { expectAccessible } from '../../../browser-tests/axe';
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
  styles.textContent = tokensCss;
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

function mount() {
  const video = document.createElement('ki-video');
  video.id = 'recording';
  video.label = 'Play recording';
  const media = document.createElement('video');
  video.append(media);
  const transcript = document.createElement('ki-transcript');
  transcript.setAttribute('for', video.id);
  transcript.searchable = true;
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
  (search.element() as HTMLElement).focus();
  media.currentTime = 5;
  media.dispatchEvent(new Event('timeupdate'));
  await expect
    .poll(() => transcript.shadowRoot?.querySelector('[aria-current]')?.textContent)
    .toContain('Leo');
  expect((search.element().getRootNode() as ShadowRoot).activeElement).toBe(search.element());
});

it('S2: seeks from its keyboard and pointer controls', async () => {
  const { media } = mount();
  const later = page.getByRole('button', { name: 'Play from 0:04' });
  await expect.element(later).toBeEnabled();
  (later.element() as HTMLElement).focus();
  await userEvent.keyboard('{Enter}');
  expect(media.currentTime).toBe(4);
  await page.getByRole('button', { name: 'Play from 0:00' }).click();
  expect(media.currentTime).toBe(0);
});

it('follows and seeks a linked audio player', async () => {
  const { transcript } = mount();
  const audio = document.createElement('ki-audio');
  audio.id = 'audio-recording';
  audio.src = new URL('../ki-audio/fixtures/three-tones.wav', import.meta.url).href;
  fixture.prepend(audio);
  transcript.setAttribute('for', audio.id);
  await expect
    .poll(() => audio.shadowRoot?.querySelector('audio')?.duration ?? 0)
    .toBeGreaterThan(1);
  await audio.seek(0.5);
  await expect.poll(() => audio.getCurrentTime()).toBe(0.5);
  await page.getByRole('button', { name: 'Play from 0:00' }).click();
  await expect.poll(() => audio.getCurrentTime()).toBe(0);
  await expect
    .poll(() => transcript.shadowRoot?.querySelector('[aria-current]')?.textContent)
    .toContain('Ana');
});

it('S3: exposes the current cue, ordered list and named button', async () => {
  const { transcript } = mount();
  await expect.element(page.getByRole('list', { name: 'Transcript' })).toBeVisible();
  await expect.element(page.getByRole('button', { name: 'Play from 0:00' })).toBeVisible();
  await expect
    .poll(() => transcript.shadowRoot?.querySelector('ol > [aria-current]')?.textContent)
    .toContain('Ana');
  await expectAccessible(fixture);
});

it('S4: matches the speaker when searching', async () => {
  mount();
  await page.getByRole('searchbox').fill('leo');
  await expect.element(page.getByText('Leo', { exact: true })).toBeVisible();
  await expect.element(page.getByText('Ana', { exact: true })).not.toBeInTheDocument();
});

it('S5: loads WebVTT with a voice annotation and literal cue text', async () => {
  vi.spyOn(window, 'fetch').mockResolvedValueOnce(
    new Response('WEBVTT\n\n00:04.000 --> 00:08.000\n<v Leo><b>Release</b>\n'),
  );
  const transcript = document.createElement('ki-transcript');
  transcript.src = '/recording.vtt';
  fixture.append(transcript);
  await expect.element(page.getByText('Leo', { exact: true })).toBeVisible();
  await expect.element(page.getByText('<b>Release</b>', { exact: true })).toBeVisible();
  await expect.element(page.getByText('0:04', { exact: true })).toBeVisible();
});

it('S6: repaints the active cue from its surface token', async () => {
  const { transcript } = mount();
  await expect.poll(() => transcript.shadowRoot?.querySelector('[aria-current]')).not.toBeNull();
  expectTokenPaint(transcript, 'cue', '--ki-transcript-current-bg', 'backgroundColor');
});
