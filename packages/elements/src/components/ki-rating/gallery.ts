import '../../../icons/heart.js';

import { row } from '../../../browser-tests/visual/fixtures';
import type { VisualGallery } from '../../../browser-tests/visual/galleries';

const heart =
  'icon-name="heart" option-singular-label="{value} heart" option-label="{value} hearts"';

export default {
  focusFirst: true,
  html: [
    row('<ki-rating readonly label="Average review score" value="4.3"></ki-rating>'),
    row('<ki-rating label="How useful was the answer?" value="3"></ki-rating>'),
    row('<ki-rating label="Rate this experience" value="2.5" precision="0.5"></ki-rating>'),
    row('<ki-rating label="Rate the clarity" value="2.5" precision="0.5" dir="rtl"></ki-rating>'),
    row('<ki-rating label="Feedback closed" value="3" disabled></ki-rating>'),
    row(
      '<ki-rating data-onmars tone="primary" readonly label="Featured review score" value="4.3"></ki-rating>',
    ),
    row(
      '<ki-rating data-onmars tone="primary" label="Rate this release" value="2.5" precision="0.5"></ki-rating>',
    ),
    row(`<ki-rating data-onmars label="Enjoyment" value="2.5" precision="0.5" ${heart}></ki-rating>
      <ki-rating data-onmars tone="primary" label="Featured experience" value="2.5" precision="0.5" ${heart}></ki-rating>`),
  ].join(''),
  prepare: (wrapper) => {
    if (wrapper.closest('[data-ki-theme="material3"]')) {
      for (const rating of wrapper.querySelectorAll('ki-rating[data-onmars]')) {
        rating.parentElement?.remove();
      }
    }
    return Promise.resolve();
  },
} satisfies VisualGallery;
