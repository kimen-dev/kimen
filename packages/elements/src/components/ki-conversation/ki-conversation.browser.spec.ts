// @spec:115-ki-conversation
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { expectAccessible, parkPointer } from '../../../browser-tests/axe';
import { defineCustomElement as defineConversation } from '../../../dist/components/ki-conversation.js';
import { defineCustomElement as defineLink } from '../../../dist/components/ki-link.js';
import { defineCustomElement as defineMarkdown } from '../../../dist/components/ki-markdown.js';
import { defineCustomElement as defineMessage } from '../../../dist/components/ki-message.js';

const style = document.createElement('style');
const fixture = document.createElement('main');
const jump = page.getByRole('button', { name: 'Jump to latest' });
const log = page.getByRole('log', { name: 'Project chat' });
const browserCommands = commands as unknown as {
  emulateReducedMotion: (value: 'reduce' | 'no-preference' | null) => Promise<void>;
};

beforeAll(() => {
  defineConversation();
  defineMessage();
  style.textContent = tokensCss;
  document.head.append(style);
  document.body.append(fixture);
});

afterEach(async () => {
  fixture.replaceChildren();
  await parkPointer();
});

afterAll(() => {
  fixture.remove();
  style.remove();
});

function message(text: string, streaming = false): HTMLElement {
  const element = document.createElement('ki-message');
  element.textContent = text;
  element.toggleAttribute('streaming', streaming);
  return element;
}

async function mount(follow = true, streaming = false) {
  const conversation = document.createElement('ki-conversation');
  conversation.setAttribute('label', 'Project chat');
  conversation.toggleAttribute('stick-to-bottom', follow);
  conversation.style.blockSize = '180px';
  const history = Array.from({ length: 12 }, (_, index) => message(`Reply ${String(index + 1)}`));
  const latest = message('Latest reply', streaming);
  conversation.append(...history, latest);
  fixture.append(conversation);
  await expect.element(log).toBeVisible();
  const viewport = conversation.shadowRoot?.querySelector<HTMLElement>('[part="log"]');
  if (!viewport) throw new Error('The conversation log part is missing');
  await expect.poll(() => viewport.scrollHeight > viewport.clientHeight).toBe(true);
  return { conversation, viewport, latest };
}

async function expectAtEnd(viewport: HTMLElement): Promise<void> {
  await expect
    .poll(() => Math.abs(viewport.scrollHeight - viewport.clientHeight - viewport.scrollTop))
    .toBeLessThanOrEqual(1);
}

async function pause(viewport: HTMLElement): Promise<void> {
  await expectAtEnd(viewport);
  viewport.scrollTop = 0;
  await expect.element(jump).toBeVisible();
}

it('S3 follows a message appended below the visible area', async () => {
  const { conversation, viewport } = await mount();
  await expectAtEnd(viewport);
  const before = viewport.scrollHeight;
  conversation.append(message('Reply appended'));
  await expect.poll(() => viewport.scrollHeight).toBeGreaterThan(before);
  await expectAtEnd(viewport);
  await expect.element(jump).not.toBeInTheDocument();
});

it('S4 follows growth within an existing streaming reply', async () => {
  const { latest, viewport } = await mount(true, true);
  await expectAtEnd(viewport);
  const before = viewport.scrollHeight;
  const paragraphs = Array.from({ length: 8 }, () => {
    const paragraph = document.createElement('p');
    paragraph.textContent = 'The assistant added more text.';
    return paragraph;
  });
  latest.append(...paragraphs);
  // The prior automatic scroll can notify after the next chunk changes layout.
  viewport.dispatchEvent(new Event('scroll'));
  await expect.poll(() => viewport.scrollHeight).toBeGreaterThan(before);
  await expectAtEnd(viewport);
});

it('S5 preserves scrollback when another message arrives', async () => {
  const { conversation, viewport } = await mount();
  await pause(viewport);
  const before = viewport.scrollHeight;
  conversation.append(message('Reply appended'));
  await expect.poll(() => viewport.scrollHeight).toBeGreaterThan(before);
  expect(viewport.scrollTop).toBe(0);
  await expect.element(jump).toBeVisible();
});

it('S6 leaves following disabled by default', async () => {
  const { conversation, viewport } = await mount(false);
  const before = viewport.scrollHeight;
  conversation.append(message('Reply appended'));
  await expect.poll(() => viewport.scrollHeight).toBeGreaterThan(before);
  expect(viewport.scrollTop).toBe(0);
  await expect.element(jump).not.toBeInTheDocument();
});

it('S7 resumes following after the reader goes back to the end', async () => {
  const { conversation, viewport } = await mount();
  await pause(viewport);
  viewport.scrollTop = viewport.scrollHeight;
  await expect.element(jump).not.toBeInTheDocument();
  const before = viewport.scrollHeight;
  conversation.append(message('Reply appended'));
  await expect.poll(() => viewport.scrollHeight).toBeGreaterThan(before);
  await expectAtEnd(viewport);
});

it('S7 keeps following when a scroll notification arrives after a new message', async () => {
  const { conversation, viewport } = await mount();
  await pause(viewport);
  viewport.scrollTop = viewport.scrollHeight;
  // Deliver the return scroll and a later notification for the same offset
  // with transcript growth in between, before the resize observer can follow.
  viewport.dispatchEvent(new Event('scroll'));
  const before = viewport.scrollHeight;
  conversation.append(message('Reply appended'));
  viewport.dispatchEvent(new Event('scroll'));

  await expect.poll(() => viewport.scrollHeight).toBeGreaterThan(before);
  await expectAtEnd(viewport);
  await expect.element(jump).not.toBeInTheDocument();
});

it('S8 returns to the latest reply and restores log focus using the keyboard', async () => {
  const { conversation, viewport } = await mount();
  await pause(viewport);
  viewport.focus({ preventScroll: true });

  await userEvent.tab();
  await expect.element(jump).toBeVisible();
  const button = jump.element();
  const root = button.getRootNode();
  await expect.poll(() => root instanceof ShadowRoot && root.activeElement === button).toBe(true);
  await userEvent.keyboard('{Enter}');

  await expectAtEnd(viewport);
  await expect.element(jump).not.toBeInTheDocument();
  expect(conversation.shadowRoot?.activeElement).toBe(viewport);
});

it('S16 floats a small jump button with an arrow without changing the log height', async () => {
  const { conversation, viewport } = await mount();
  conversation.style.blockSize = '9rem';
  await expectAtEnd(viewport);
  const before = viewport.getBoundingClientRect();
  fixture.insertAdjacentHTML(
    'beforeend',
    '<ki-button variant="secondary" size="sm">Reference button</ki-button>',
  );
  const reference = page.getByRole('button', { name: 'Reference button' });
  await expect.element(reference).toBeVisible();
  await pause(viewport);

  const after = viewport.getBoundingClientRect();
  const bounds = jump.element().getBoundingClientRect();
  expect(after.height).toBe(before.height);
  expect(bounds.height).toBeCloseTo(reference.element().getBoundingClientRect().height);
  expect(bounds.left + bounds.width / 2).toBeCloseTo(after.left + after.width / 2, 0);
  expect(bounds.bottom).toBeLessThan(after.bottom);
  expect(bounds.top).toBeGreaterThan(after.top);
  const icon = conversation.shadowRoot?.querySelector<HTMLKiIconElement>(
    '[part="jump"] ki-icon[slot="start"]',
  );
  expect(icon?.name).toBe('arrow-down');
  await expect.poll(() => icon?.shadowRoot?.querySelector('svg')).toBeTruthy();
});

interface JumpFrame {
  top: number;
  shown: boolean;
  focus: Element | null;
}

/** Records the log offset, the jump part and the shadow-aware focus on every frame until stopped. */
function recordFrames(conversation: HTMLElement, viewport: HTMLElement) {
  const frames: JumpFrame[] = [];
  let recording = true;
  const sample = (): void => {
    if (!recording) return;
    const root = conversation.shadowRoot;
    frames.push({
      top: viewport.scrollTop,
      shown: root?.querySelector('[part="jump"]') != null,
      focus: root?.activeElement ?? null,
    });
    requestAnimationFrame(sample);
  };
  requestAnimationFrame(sample);
  return {
    /** Keeps recording for a few more frames so a late scroll cannot hide a flash. */
    stop: async (extraFrames = 12): Promise<JumpFrame[]> => {
      for (let frame = 0; frame < extraFrames; frame += 1) {
        await new Promise((resolve) => requestAnimationFrame(resolve));
      }
      recording = false;
      return frames;
    },
  };
}

it('S17 animates through scrollback before hiding the jump button and restoring focus', async () => {
  try {
    await browserCommands.emulateReducedMotion('no-preference');
    await expect
      .poll(() => matchMedia('(prefers-reduced-motion: no-preference)').matches)
      .toBe(true);
    const { conversation, viewport } = await mount();
    await pause(viewport);
    const host = conversation.shadowRoot?.querySelector('[part="jump"]');
    const button = jump.element() as HTMLButtonElement;
    button.focus({ preventScroll: true });
    const destination = viewport.scrollHeight - viewport.clientHeight;
    const recording = recordFrames(conversation, viewport);

    button.click();
    await expectAtEnd(viewport);
    await expect.element(jump).not.toBeInTheDocument();
    const frames = await recording.stop();

    const gliding = frames.filter(({ top }) => destination - top > 1);
    // At least one painted frame sits strictly between the start and the end.
    expect(gliding.some(({ top }) => top > 0)).toBe(true);
    // While the log glides the button stays available and keeps focus.
    expect(gliding.every(({ shown, focus }) => shown && focus === host)).toBe(true);
    // Once hidden it never comes back: no frame marks the reader away from the end.
    const hiddenAt = frames.findIndex(({ shown }) => !shown);
    expect(hiddenAt).toBeGreaterThan(0);
    expect(destination - (frames[hiddenAt]?.top ?? 0)).toBeLessThanOrEqual(1);
    expect(frames.slice(hiddenAt).some(({ shown }) => shown)).toBe(false);
    expect(frames.at(-1)?.focus).toBe(viewport);
    expect(conversation.shadowRoot?.activeElement).toBe(viewport);
  } finally {
    await browserCommands.emulateReducedMotion(null);
  }
});

it('S18 jumps instantly under reduced motion, then hides the jump button and restores focus', async () => {
  try {
    await browserCommands.emulateReducedMotion('reduce');
    await expect.poll(() => matchMedia('(prefers-reduced-motion: reduce)').matches).toBe(true);
    const { conversation, viewport } = await mount();
    await pause(viewport);
    const button = jump.element() as HTMLButtonElement;
    button.focus({ preventScroll: true });

    button.click();
    expect(viewport.scrollHeight - viewport.clientHeight - viewport.scrollTop).toBeLessThanOrEqual(
      1,
    );
    await expect.element(jump).not.toBeInTheDocument();
    expect(conversation.shadowRoot?.activeElement).toBe(viewport);
  } finally {
    await browserCommands.emulateReducedMotion(null);
  }
});

it('S19 applies the jump offset and shadow configured by the theme', async () => {
  try {
    await browserCommands.emulateReducedMotion('reduce');
    const { conversation, viewport } = await mount();
    const shadow = 'rgb(15, 20, 25) 0px 1px 3px 0px';
    conversation.style.setProperty('--ki-conversation-jump-offset', '19px');
    conversation.style.setProperty('--ki-conversation-jump-shadow', shadow);
    await pause(viewport);

    const button = jump.element();
    expect(
      viewport.getBoundingClientRect().bottom - button.getBoundingClientRect().bottom,
    ).toBeCloseTo(19, 0);
    expect(getComputedStyle(button).boxShadow).toBe(shadow);
  } finally {
    await browserCommands.emulateReducedMotion(null);
  }
});

it('S19 keeps the configured jump shadow while the control is hovered and pressed', async () => {
  try {
    await browserCommands.emulateReducedMotion('reduce');
    const { conversation, viewport } = await mount();
    const shadow = 'rgb(15, 20, 25) 0px 1px 3px 0px';
    conversation.style.setProperty('--ki-conversation-jump-shadow', shadow);
    await pause(viewport);
    const button = jump.element();
    expect(getComputedStyle(button).boxShadow).toBe(shadow);

    await userEvent.hover(button);
    await expect.poll(() => button.matches(':hover')).toBe(true);
    expect(getComputedStyle(button).boxShadow).toBe(shadow);

    const down = new Promise<void>((resolve) => {
      button.addEventListener(
        'pointerdown',
        () => {
          resolve();
        },
        { once: true },
      );
    });
    // Chaining starts the press without waiting for its release, so the
    // pressed style can be read while the mouse button is still down.
    const release = userEvent.click(button, { delay: 300 }).then(() => undefined);
    await Promise.race([down, release]);
    await new Promise((resolve) => requestAnimationFrame(resolve));
    const pressed = {
      active: button.matches(':active'),
      shadow: getComputedStyle(button).boxShadow,
    };
    await release;
    expect(pressed).toEqual({ active: true, shadow });
  } finally {
    await browserCommands.emulateReducedMotion(null);
  }
});

it('S9 exposes a named polite log with named articles, separate from the composer', async () => {
  fixture.innerHTML = `
    <ki-conversation label="Project chat">
      <ki-message role="user">Where are the docs?</ki-message>
      <ki-message role="event">Searched the docs</ki-message>
      <ki-message role="assistant" author="Ava said">Here are the docs.</ki-message>
    </ki-conversation>
    <label>Compose a message <textarea></textarea></label>
  `;

  await expect.element(log).toHaveAttribute('aria-live', 'polite');
  await expect.element(page.getByRole('article', { name: 'You said' })).toBeVisible();
  await expect.element(page.getByRole('article', { name: 'System event' })).toBeVisible();
  await expect.element(page.getByRole('article', { name: 'Ava said' })).toBeVisible();
  await expect.element(page.getByRole('textbox', { name: 'Compose a message' })).toBeVisible();
  const slot = log.element().querySelector('slot');
  const messages = Array.from(fixture.querySelectorAll('ki-message'));
  expect(slot?.assignedElements()).toEqual(messages);
  expect(fixture.querySelector('ki-message[role]')).toBeNull();
  await expectAccessible(fixture);
});

it('S20 presents a Markdown reply with a heading and approved navigation', async () => {
  defineLink();
  defineMarkdown();
  const conversation = document.createElement('ki-conversation');
  conversation.setAttribute('label', 'Project chat');
  const reply = message('');
  const markdown = document.createElement('ki-markdown');
  markdown.textContent =
    '# Release ready\n\n[Read the guide](/guide)\n\n[Blocked](javascript&colon;alert)';
  reply.append(markdown);
  conversation.append(reply);
  fixture.append(conversation);

  await expect.element(page.getByRole('heading', { name: 'Release ready' })).toBeVisible();
  await expect
    .element(page.getByRole('link', { name: 'Read the guide' }))
    .toHaveAttribute('href', '/guide');
  await expect.element(page.getByText('Blocked', { exact: true })).toBeVisible();
  await expect.element(page.getByRole('link', { name: 'Blocked' })).not.toBeInTheDocument();
});
