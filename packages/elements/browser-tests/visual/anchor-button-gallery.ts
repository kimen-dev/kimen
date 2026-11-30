import anchorButtonCss from '@kimen/tokens/css/anchor-button.css?raw';
import { defineCustomElement } from '../../dist/components/ki-button.js';
import { buttonSizes, buttonVariants, row } from './fixtures';
import type { VisualGallery } from './galleries';
import { runVisualSuite } from './harness';

function pair(variant: string, size = 'md', tone = 'neutral', label = variant): string {
  return `<a data-ki-button="${variant}" data-ki-size="${size}" data-ki-tone="${tone}" href="#start">${label}</a>
    <ki-button variant="${variant}" size="${size}" tone="${tone}" href="#start">${label}</ki-button>`;
}

const gallery = {
  width: 640,
  html: [
    ...[...buttonVariants, 'outline'].map((variant) => row(pair(variant))),
    row(buttonSizes.map((size) => pair('primary', size, 'neutral', size)).join('')),
    row(pair('secondary', 'md', 'danger', 'Danger') + pair('primary', 'md', 'success', 'Success')),
  ].join(''),
  prepare: async (wrapper) => {
    const style = document.createElement('style');
    style.textContent = anchorButtonCss;
    wrapper.prepend(style);
    await document.fonts.ready;
    if (wrapper.scrollWidth > window.innerWidth || wrapper.scrollHeight > window.innerHeight) {
      throw new Error(
        `Anchor button gallery exceeds the capture: ${String(wrapper.scrollWidth)} × ${String(wrapper.scrollHeight)} px`,
      );
    }
  },
} satisfies VisualGallery;

export function runAnchorButtonGallery(scheme: 'light' | 'dark'): void {
  runVisualSuite({ name: 'anchor-button', define: [defineCustomElement], scheme, gallery });
}
