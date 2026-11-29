import '../../../icons/archive.js';
import '../../../icons/bold.js';
import '../../../icons/italic.js';
import '../../../icons/link.js';
import '../../../icons/mail.js';
import '../../../icons/reply.js';
import '../../../icons/zoom-in.js';
import '../../../icons/zoom-out.js';

import { row } from '../../../browser-tests/visual/fixtures';
import type { VisualGallery } from '../../../browser-tests/visual/galleries';

const action = (name: string, icon: string, attributes = '') =>
  `<ki-icon-button variant="quaternary" size="sm" label="${name}" ${attributes}><ki-icon name="${icon}"></ki-icon></ki-icon-button>`;

export default {
  width: 400,
  html: [
    row(`<ki-toolbar label="Formatting">
      ${action('Bold', 'bold', 'toggle selected')}
      ${action('Italic', 'italic')}
      <ki-divider orientation="vertical"></ki-divider>
      ${action('Insert link', 'link')}
    </ki-toolbar>`),
    row(`<ki-toolbar label="Message actions" tone="vibrant" dir="rtl">
      ${action('Archive', 'archive')}
      ${action('Mark unread', 'mail')}
      <ki-button slot="fab" variant="primary" size="sm">
        <ki-icon slot="start" name="reply"></ki-icon>Reply
      </ki-button>
    </ki-toolbar>`),
    row(`<ki-toolbar label="Zoom" orientation="vertical" data-ki-density="touch">
      ${action('Zoom in', 'zoom-in')}
      <ki-divider></ki-divider>
      ${action('Zoom out', 'zoom-out')}
    </ki-toolbar>`),
    row(`<ki-toolbar variant="inline" label="View options">
      ${action('Zoom in', 'zoom-in')}
      ${action('Zoom out', 'zoom-out')}
    </ki-toolbar>`),
    `<div style="transform:translateZ(0);min-block-size:var(--ki-toolbar-height);">
      <ki-toolbar variant="docked" label="Message actions on compact screen">
        ${action('Archive', 'archive')}
        ${action('Mark unread', 'mail')}
        ${action('Reply', 'reply')}
      </ki-toolbar>
    </div>`,
  ].join(''),
} satisfies VisualGallery;
