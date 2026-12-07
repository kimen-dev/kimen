import { createRoot } from 'react-dom/client';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { KiCodeInput } from '../src/ki-code-input';
import { KiColorPicker } from '../src/ki-color-picker';
import { KiCombobox } from '../src/ki-combobox';
import { KiDatePicker } from '../src/ki-date-picker';
import { KiFileUpload } from '../src/ki-file-upload';
import { KiOption } from '../src/ki-option';

const style = document.createElement('link');
style.rel = 'stylesheet';
style.href = new URL('../../tokens/dist/css/tokens.css', import.meta.url).href;
beforeAll(async () => {
  await new Promise<void>((resolve, reject) => {
    style.onload = () => {
      resolve();
    };
    style.onerror = () => {
      reject(new Error('The form fixture could not load its token stylesheet'));
    };
    document.head.append(style);
  });
});
afterAll(() => {
  style.remove();
});
const fixtures = document.createElement('main');
document.body.append(fixtures);
let root: ReturnType<typeof createRoot> | undefined;
afterEach(() => {
  root?.unmount();
});

it('calls onChange once per user commit alongside the Kimen callback', async () => {
  const change =
    vi.fn<(event: { currentTarget: EventTarget | null; nativeEvent: Event }) => void>();
  const complete = vi.fn();
  const color = vi.fn();
  const date = vi.fn();
  const added = vi.fn();
  const values: string[] = [];
  change.mockImplementation((event) => {
    expect(event.nativeEvent.composed).toBe(true);
    const sender = event.currentTarget;
    if (sender instanceof HTMLElement) values.push(sender.localName);
  });
  root = createRoot(fixtures);
  root.render(
    <form>
      <KiCodeInput label="Code" length={4} onChange={change} onKiComplete={complete} />
      <KiColorPicker
        label="Accent"
        inline
        swatches="#1a9a8a"
        onChange={change}
        onKiChange={color}
      />
      <KiCombobox label="Assignee" onChange={change}>
        <KiOption value="ana">Ana Ruiz</KiOption>
      </KiCombobox>
      <KiDatePicker
        label="Departure"
        locale="en-GB"
        value="2026-11-12"
        onChange={change}
        onKiChange={date}
      />
      <KiFileUpload onChange={change} onKiFilesAdd={added} />
    </form>,
  );

  const code = page.getByRole('textbox', { name: 'Code' });
  await code.fill('0142');
  await userEvent.tab();
  await page.getByRole('button', { name: '#1a9a8a' }).click();
  await page.getByRole('combobox', { name: 'Assignee' }).fill('Ana');
  await page.getByRole('option', { name: 'Ana Ruiz' }).click();
  await page.getByRole('textbox', { name: 'Departure' }).fill('20/11/2026');
  await userEvent.tab();

  const picker = fixtures.querySelector('ki-file-upload')?.shadowRoot?.querySelector('input');
  if (!picker) throw new Error('Missing native chooser');
  const files = new DataTransfer();
  files.items.add(new File(['proof'], 'proof.txt'));
  picker.files = files.files;
  picker.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
  picker.dispatchEvent(new Event('change', { bubbles: true }));

  expect(values).toEqual([
    'ki-code-input',
    'ki-color-picker',
    'ki-combobox',
    'ki-date-picker',
    'ki-file-upload',
  ]);
  expect(complete).toHaveBeenCalledOnce();
  expect(color).toHaveBeenCalledOnce();
  expect(date).toHaveBeenCalledOnce();
  expect(added).toHaveBeenCalledOnce();
});
