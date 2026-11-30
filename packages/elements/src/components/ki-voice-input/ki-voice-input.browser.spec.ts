// @spec:227-ki-voice-input
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { expectAccessible } from '../../../browser-tests/axe';
import { expectTokenPaint } from '../../../browser-tests/token-paint';
import { defineCustomElement } from '../../../dist/components/ki-voice-input.js';
import { defineCustomElement as definePrompt } from '../../../dist/components/ki-prompt-input.js';

const styles = document.createElement('style');
const fixture = document.createElement('main');

beforeAll(() => {
  defineCustomElement();
  definePrompt();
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
  const voice = document.createElement('ki-voice-input');
  fixture.append(voice);
  return voice;
}

it('S1: emits the local recording and stops the input track', async () => {
  const track = { stop: vi.fn() };
  vi.spyOn(navigator.mediaDevices, 'getUserMedia').mockResolvedValue({
    getTracks: () => [track],
    getAudioTracks: () => [track],
  } as unknown as MediaStream);
  class Recorder extends EventTarget {
    state = 'inactive';
    mimeType = 'audio/webm';
    start() {
      this.state = 'recording';
    }
    stop() {
      this.state = 'inactive';
      this.dispatchEvent(new BlobEvent('dataavailable', { data: new Blob(['voice']) }));
      this.dispatchEvent(new Event('stop'));
    }
  }
  vi.stubGlobal('MediaRecorder', Recorder);
  const voice = mount();
  const recording = vi.fn();
  voice.addEventListener('ki-recording', recording);
  await page.getByRole('button', { name: 'Start dictation' }).click();
  await page.getByRole('button', { name: 'Stop dictation' }).click();
  const event = recording.mock.calls[0]?.[0] as CustomEvent<{ blob: Blob }> | undefined;
  expect(event?.detail.blob).toBeInstanceOf(Blob);
  expect(track.stop).toHaveBeenCalledOnce();
});

it('S2: Enter stops delegated capture', async () => {
  const voice = mount();
  voice.capture = 'host';
  voice.state = 'listening';
  const requested = vi.fn();
  voice.addEventListener('ki-record-request', requested);
  const button = page.getByRole('button', { name: 'Stop dictation' });
  await expect.element(button).toBeVisible();
  (button.element() as HTMLElement).focus();
  await userEvent.keyboard('{Enter}');
  expect(requested).toHaveBeenCalledWith(
    expect.objectContaining({ detail: { action: 'stop', maxDuration: 0 } }),
  );
});

it('S3: announces processing in a live status', async () => {
  const voice = mount();
  voice.state = 'transcribing';
  await expect.element(page.getByText('Transcribing', { exact: true })).toBeVisible();
  expect(voice.shadowRoot?.querySelector('[role="status"]')?.textContent).toBe('Transcribing');
  await expectAccessible(fixture);
});

it('S4: reports denied permission and leaves the retry button available', async () => {
  vi.spyOn(navigator.mediaDevices, 'getUserMedia').mockRejectedValue(
    new DOMException('Denied', 'NotAllowedError'),
  );
  mount();
  await page.getByRole('button', { name: 'Start dictation' }).click();
  await expect.element(page.getByText('Microphone access was denied')).toBeVisible();
  await expect.element(page.getByRole('button', { name: 'Start dictation' })).toBeEnabled();
});

it('S5: requests host capture when MediaRecorder is unavailable', async () => {
  vi.stubGlobal('MediaRecorder', undefined);
  const voice = mount();
  const requested = vi.fn();
  voice.addEventListener('ki-record-request', requested);
  await page.getByRole('button', { name: 'Start dictation' }).click();
  expect(requested).toHaveBeenCalledWith(
    expect.objectContaining({ detail: { action: 'start', maxDuration: 0 } }),
  );
});

it('S6: appends returned words without sending the prompt', async () => {
  const prompt = document.createElement('ki-prompt-input');
  prompt.id = 'dictated-prompt';
  prompt.label = 'Prompt';
  prompt.value = 'Today';
  fixture.append(prompt);
  const submitted = vi.fn();
  prompt.addEventListener('ki-submit', submitted);
  const voice = mount();
  voice.setAttribute('for', prompt.id);
  voice.transcript = 'we test';
  await expect.poll(() => prompt.value).toBe('Today we test');
  expect(submitted).not.toHaveBeenCalled();
});

it('S7: repaints the listening capsule from its surface token', async () => {
  const voice = mount();
  voice.state = 'listening';
  await expect.element(page.getByRole('button', { name: 'Stop dictation' })).toBeVisible();
  expectTokenPaint(voice, 'recording', '--ki-voice-input-recording-bg', 'backgroundColor');
});

it('releases a microphone granted after the component is detached', async () => {
  const track = { stop: vi.fn() };
  let grant!: (stream: MediaStream) => void;
  const permission = new Promise<MediaStream>((resolve) => {
    grant = resolve;
  });
  vi.spyOn(navigator.mediaDevices, 'getUserMedia').mockReturnValue(permission);
  vi.stubGlobal('MediaRecorder', class Recorder extends EventTarget {});
  const voice = mount();
  const recording = vi.fn();
  voice.addEventListener('ki-recording', recording);
  await page.getByRole('button', { name: 'Start dictation' }).click();
  await expect
    .element(page.getByText('Requesting microphone access', { exact: true }))
    .toBeVisible();
  voice.remove();
  grant({ getTracks: () => [track] } as unknown as MediaStream);
  await expect.poll(() => track.stop.mock.calls.length).toBe(1);
  expect(recording).not.toHaveBeenCalled();
});
