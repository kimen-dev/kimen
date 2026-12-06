// @spec:120-ki-rating
import { flushSync } from 'react-dom';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { assert, expect, it, onTestFinished, vi } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { KiRating } from '../src/ki-rating';

const [tokens] = Object.values(
  import.meta.glob<string>('../../tokens/dist/css/tokens.css', {
    query: '?raw',
    import: 'default',
    eager: true,
  }),
);

const browser = commands as unknown as {
  emulateReducedMotion: (value: 'reduce' | null) => Promise<void>;
};

it('S25 keeps the hydrated RTL rating at its committed score through rejection and retry', async () => {
  assert.exists(tokens);
  const surface = document.createElement('main');
  const css = document.createElement('style');
  css.textContent = tokens;
  document.head.append(css);
  document.body.append(surface);
  onTestFinished(async () => {
    surface.remove();
    css.remove();
    await browser.emulateReducedMotion(null);
  });

  await browser.emulateReducedMotion('reduce');
  const onKiActivate = vi.fn<(event: CustomEvent<{ current: number; proposed: number }>) => void>();
  const onKiChange = vi.fn();
  const onRecoverableError = vi.fn();
  const view = (value: number) => (
    <form dir="rtl">
      <KiRating
        {...{ 'defer-hydration': '' }}
        controlled
        name="quality"
        label="Usefulness"
        max={3}
        value={value}
        onKiActivate={onKiActivate}
        onKiChange={onKiChange}
      />
    </form>
  );
  surface.innerHTML = renderToString(view(1));
  const form = surface.querySelector('form');
  const rating = form?.querySelector('ki-rating');
  assert.exists(form);
  assert.exists(rating);
  expect(rating.hasAttribute('defer-hydration')).toBe(true);

  const root = hydrateRoot(surface, view(1), { onRecoverableError });
  onTestFinished(() => {
    root.unmount();
  });

  const one = page.getByRole('radio', { name: '1 star', exact: true });
  const three = page.getByRole('radio', { name: '3 stars', exact: true });
  const snapshot = () => [
    rating.shadowRoot?.querySelector<HTMLInputElement>('input:checked')?.value,
    new FormData(form).get('quality'),
  ];
  const expectHeld = async () => {
    await expect.element(one).toBeChecked();
    await expect.element(three).not.toBeChecked();
    expect(snapshot()).toEqual(['1', '1']);
    expect(onKiChange).not.toHaveBeenCalled();
    const scale = rating.shadowRoot?.querySelector('[part="scale"]');
    assert.exists(scale);
    expect(scale.getAnimations({ subtree: true })).toEqual([]);
  };

  await expectHeld();
  expect(surface.querySelector('form')).toBe(form);
  expect(form.querySelector('ki-rating')).toBe(rating);
  expect(rating.hasAttribute('defer-hydration')).toBe(false);
  expect(onRecoverableError).not.toHaveBeenCalled();
  expect(matchMedia('(prefers-reduced-motion: reduce)').matches).toBe(true);
  expect(one.element().getBoundingClientRect().left).toBeGreaterThan(
    three.element().getBoundingClientRect().left,
  );

  (one.element() as HTMLElement).focus();
  await userEvent.keyboard('{ArrowRight}');

  await expect.poll(() => onKiActivate.mock.calls.length).toBe(1);
  expect(rating.shadowRoot?.activeElement).toBe(three.element());
  // The application declines the first proposal and leaves the value at one.
  await expectHeld();

  await three.click();

  await expect.poll(() => onKiActivate.mock.calls.length).toBe(2);
  await expectHeld();
  expect(onKiActivate.mock.calls.map(([event]) => event.detail)).toEqual([
    { current: 1, proposed: 3 },
    { current: 1, proposed: 3 },
  ]);

  flushSync(() => {
    root.render(view(3));
  });

  await expect.element(three).toBeChecked();
  await expect.element(one).not.toBeChecked();
  expect(snapshot()).toEqual(['3', '3']);
  expect(onKiActivate).toHaveBeenCalledTimes(2);
  expect(onKiChange).not.toHaveBeenCalled();
  expect(onRecoverableError).not.toHaveBeenCalled();
});
