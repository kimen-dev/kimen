// @spec:227-ki-voice-input
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { expectAccessible } from '../../../browser-tests/axe';
import { expectTokenPaint } from '../../../browser-tests/token-paint';
import { defineCustomElement } from '../../../dist/components/ki-voice-input.js';
import { defineCustomElement as definePrompt } from '../../../dist/components/ki-prompt-input.js';
import { connectVoiceInputDemos, voiceInputDemo } from '../../examples/voice-input';
import { Listening, Playground } from './ki-voice-input.stories';

const styles = document.createElement('style');
const fixture = document.createElement('main');
const status = (voice: HTMLKiVoiceInputElement) =>
  voice.shadowRoot?.querySelector('[part~="status"][role="status"]');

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

it.each(['finish', 'cancel', 'disconnect'] as const)(
  'S1: releases the microphone on %s and delivers bytes only on finish',
  async (outcome) => {
    const track = { stop: vi.fn() };
    vi.spyOn(navigator.mediaDevices, 'getUserMedia').mockResolvedValue({
      getTracks: () => [track],
      getAudioTracks: () => [track],
    } as unknown as MediaStream);
    let finish!: () => void;
    class Recorder extends EventTarget {
      state = 'inactive';
      mimeType = 'audio/webm';
      start() {
        this.state = 'recording';
      }
      stop() {
        this.state = 'inactive';
        finish = () => {
          this.dispatchEvent(
            Object.assign(new Event('dataavailable'), { data: new Blob(['voice']) }),
          );
          this.dispatchEvent(new Event('stop'));
        };
      }
    }
    vi.stubGlobal('MediaRecorder', Recorder);
    const voice = mount();
    const recording = vi.fn();
    voice.addEventListener('ki-recording', recording);
    await page.getByRole('button', { name: 'Start dictation' }).click();
    await page.getByRole('button', { name: 'Stop dictation' }).click();
    await expect.poll(() => status(voice)?.textContent).toBe('Transcribing');
    expect(recording).not.toHaveBeenCalled();
    if (outcome === 'cancel') voice.state = 'idle';
    if (outcome === 'disconnect') voice.remove();
    finish();
    expect(track.stop).toHaveBeenCalledOnce();
    if (outcome === 'finish') {
      expect(recording).toHaveBeenCalledOnce();
      const event = recording.mock.calls[0]?.[0] as CustomEvent<{ blob: Blob }>;
      expect(await event.detail.blob.text()).toBe('voice');
      expect(event.detail.blob.type).toBe('audio/webm');
    } else {
      expect(recording).not.toHaveBeenCalled();
    }
  },
);

it('S2: Enter stops delegated capture', async () => {
  const voice = mount();
  voice.capture = 'host';
  const requested = vi.fn((event: Event) => {
    const { action } = (event as CustomEvent<{ action: string }>).detail;
    voice.state = action === 'start' ? 'listening' : 'transcribing';
  });
  voice.addEventListener('ki-record-request', requested);
  const start = page.getByRole('button', { name: 'Start dictation' });
  await expect.element(start).toBeVisible();
  (start.element() as HTMLElement).focus();
  await userEvent.keyboard('{Enter}');
  expect(requested).toHaveBeenNthCalledWith(
    1,
    expect.objectContaining({ detail: { action: 'start', maxDuration: 0 } }),
  );
  const button = page.getByRole('button', { name: 'Stop dictation' });
  await expect.element(button).toBeVisible();
  expect(button.element().matches(':focus')).toBe(true);
  await userEvent.keyboard('{Enter}');
  expect(requested).toHaveBeenNthCalledWith(
    2,
    expect.objectContaining({ detail: { action: 'stop', maxDuration: 0 } }),
  );
  await expect.poll(() => status(voice)?.textContent).toBe('Transcribing');
});

it('S3: announces processing in a live status', async () => {
  const voice = mount();
  await expect.element(page.getByRole('button', { name: 'Start dictation' })).toBeEnabled();
  const mountedStatus = status(voice);
  expect(mountedStatus).toBeInstanceOf(HTMLElement);
  expect(mountedStatus?.textContent).toBe('');
  voice.state = 'transcribing';
  await expect.poll(() => status(voice)?.textContent).toBe('Transcribing');
  expect(status(voice)).toBe(mountedStatus);
  await expectAccessible(fixture);
});

it('S4: reports denied permission and leaves the retry button available', async () => {
  // Exercise the permission path even when the runner has no native recorder.
  const recorder = vi.fn();
  vi.stubGlobal('MediaRecorder', recorder);
  vi.spyOn(navigator.mediaDevices, 'getUserMedia').mockRejectedValue(
    new DOMException('Denied', 'NotAllowedError'),
  );
  mount();
  await page.getByRole('button', { name: 'Start dictation' }).click();
  await expect.element(page.getByText('Microphone access was denied')).toBeVisible();
  await expect.element(page.getByRole('button', { name: 'Start dictation' })).toBeEnabled();
  expect(recorder).not.toHaveBeenCalled();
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

it('S6 S8: appends repeated returned words without sending the prompt', async () => {
  const prompt = document.createElement('ki-prompt-input');
  prompt.id = 'dictated-prompt';
  prompt.label = 'Prompt';
  prompt.value = 'Today';
  fixture.append(prompt);
  const submitted = vi.fn();
  prompt.addEventListener('ki-submit', submitted);
  const voice = mount();
  voice.setAttribute('for', prompt.id);
  voice.capture = 'host';
  const field = page.getByRole('textbox', { name: 'Prompt' });
  await expect.element(field).toHaveValue('Today');
  const requested = vi.fn((event: Event) => {
    const { action } = (event as CustomEvent<{ action: string }>).detail;
    voice.state = action === 'start' ? 'listening' : 'transcribing';
  });
  voice.addEventListener('ki-record-request', requested);
  const capture = async () => {
    await page.getByRole('button', { name: 'Start dictation' }).click();
    await page.getByRole('button', { name: 'Stop dictation' }).click();
    await expect.poll(() => status(voice)?.textContent).toBe('Transcribing');
  };
  await capture();
  voice.transcript = 'we test';
  await expect.element(field).toHaveValue('Today we test');
  await field.fill('');
  await capture();
  await voice.deliverTranscript('we test');
  await expect.element(field).toHaveValue('we test');
  await expect.element(page.getByRole('button', { name: 'Start dictation' })).toBeEnabled();
  await field.fill('we test again');
  expect(prompt.value).toBe('we test again');
  expect(submitted).not.toHaveBeenCalled();
});

it('the live docs demo appends each capture to the editable prompt', async () => {
  fixture.innerHTML = voiceInputDemo;
  connectVoiceInputDemos(fixture);
  const field = page.getByRole('textbox', { name: 'Report' });
  for (const transcript of ['The report is ready.', 'The report is ready. The report is ready.']) {
    await page.getByRole('button', { name: 'Start dictation' }).click();
    await expect.element(page.getByRole('meter')).toHaveAttribute('aria-valuenow', '62');
    await page.getByRole('button', { name: 'Stop dictation' }).click();
    await expect.element(field).toHaveValue(transcript);
  }
  await field.fill('The report is ready for review.');
  await expect.element(field).toHaveValue('The report is ready for review.');
});

it.each([
  ['Playground', Playground],
  ['Listening', Listening],
] as const)('the %s story responds to delegated capture', async (_, story) => {
  const voice = mount();
  Object.assign(voice, { capture: 'host' }, story.args);
  const play = story.play;
  if (!play) throw new Error('Missing story host');
  await play({ canvasElement: fixture } as Parameters<typeof play>[0]);
  if (voice.state !== 'listening') {
    await page.getByRole('button', { name: 'Start dictation' }).click();
  }
  await page.getByRole('button', { name: 'Stop dictation' }).click();
  await expect.element(page.getByRole('button', { name: 'Start dictation' })).toBeEnabled();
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
