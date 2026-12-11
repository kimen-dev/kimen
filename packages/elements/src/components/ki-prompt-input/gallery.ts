import type { KiPromptSuggestDetail } from './ki-prompt-input.mentions';
import { settleFrames } from '../../../browser-tests/visual/fixtures';
import type { VisualGallery } from '../../../browser-tests/visual/galleries';

export default {
  width: 392,
  html: [
    '<ki-prompt-input label="Message Kimen Assistant" placeholder="Ask anything, or drop a file" accept=".csv"></ki-prompt-input>',
    '<ki-prompt-input data-gallery-draft label="Draft with attachments" accept=".csv" value="Summarise the incidents and flag recurring ones."><ki-button slot="tools" variant="quaternary" size="sm">Model: Standard</ki-button></ki-prompt-input>',
    '<ki-prompt-input data-gallery-focus label="Focused draft" value="Compare the latest results"></ki-prompt-input>',
    '<ki-prompt-input label="Next message" accept=".csv" status="streaming" placeholder="Prepare your next message"></ki-prompt-input>',
    '<ki-prompt-input label="Draft with context" placeholder="Ask about the selection"><ul slot="top" aria-label="Context"><li><ki-chip>In: Part II</ki-chip></li></ul><q slot="top">The passage the person selected.</q></ki-prompt-input>',
    '<ki-prompt-input label="Waiting for a reply" busy-layout="bar" status="streaming" value="Prepare your next message"></ki-prompt-input>',
    '<ki-prompt-input label="Right-to-left draft" value="Review the report" accept=".csv" dir="rtl"></ki-prompt-input>',
    '<ki-prompt-input data-gallery-mention label="Draft with a file mention"></ki-prompt-input>',
    '<ki-prompt-input label="Unavailable composer" placeholder="Message assistant" disabled></ki-prompt-input>',
  ].join(''),
  prepare: async (wrapper) => {
    const draft = wrapper.querySelector('[data-gallery-draft]');
    const field = draft?.shadowRoot?.querySelector('[part=field]');
    if (!field) throw new Error('PromptInput gallery is missing the draft field');
    const dataTransfer = new DataTransfer();
    dataTransfer.items.add(
      new File(['id,status\n1,open'], 'incidents-q3.csv', { type: 'text/csv' }),
    );
    dataTransfer.items.add(new File(['image'], 'photo.png', { type: 'image/png' }));
    field.dispatchEvent(new DragEvent('drop', { dataTransfer, bubbles: true, cancelable: true }));
    const editor = wrapper
      .querySelector('[data-gallery-focus]')
      ?.shadowRoot?.querySelector('textarea');
    if (!editor) throw new Error('PromptInput gallery is missing the focused editor');
    const composer = wrapper.querySelector('[data-gallery-mention]');
    const mentionField = composer?.shadowRoot?.querySelector('textarea');
    if (!composer || !mentionField)
      throw new Error('PromptInput gallery is missing the mention editor');
    composer.addEventListener('ki-suggest', (event) => {
      const { respond } = (event as CustomEvent<KiPromptSuggestDetail>).detail;
      respond([{ id: 'report', kind: 'file', label: 'report.csv' }]);
    });
    mentionField.focus({ preventScroll: true });
    mentionField.value = 'Compare @r';
    mentionField.setSelectionRange(10, 10);
    mentionField.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true }));
    await settleFrames(3);
    mentionField.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    editor.focus({ preventScroll: true });
    await settleFrames(3);
  },
} satisfies VisualGallery;
