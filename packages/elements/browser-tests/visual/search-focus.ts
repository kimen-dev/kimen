import { defineCustomElement as defineKiSearch } from '../../dist/components/ki-search.js';
import { defineCustomElement as defineKiSearchSuggestion } from '../../dist/components/ki-search-suggestion.js';
import { settleFrames } from './fixtures';

// The focused bar of an open docked search. A gallery of its own: the shared
// ki-search gallery must render the same state in every theme, or a live
// theme switch keeps a focus that a fresh mount does not have.
export const searchFocusGallery = {
  name: 'ki-search-focus',
  define: [defineKiSearch, defineKiSearchSuggestion],
  gallery: {
    width: 390,
    minHeight: 330,
    html: `
      <ki-search label="Search components" mode="docked" value="dia" open>
        <ki-search-suggestion value="ki-dialog" description="Component">ki-dialog</ki-search-suggestion>
        <ki-search-suggestion value="modal-dialogs" description="Guide">Modal dialogs</ki-search-suggestion>
        <ki-search-suggestion recent>button tokens</ki-search-suggestion>
      </ki-search>
    `,
    prepare: async (wrapper: HTMLElement): Promise<void> => {
      const input = wrapper.querySelector('ki-search')?.shadowRoot?.querySelector('input');
      if (input) {
        // A blinking caret never stabilizes a capture.
        input.style.caretColor = 'transparent';
        input.focus();
      }
      await settleFrames(3);
    },
  },
};
