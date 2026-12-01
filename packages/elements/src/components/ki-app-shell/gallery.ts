import '../../../icons/house.js';
import '../../../icons/inbox.js';
import '../../../icons/settings.js';
import { expect } from 'vitest';
import { settleEntryMotion } from '../../../browser-tests/axe';
import { settleFrames } from '../../../browser-tests/visual/fixtures';
import type { VisualGallery } from '../../../browser-tests/visual/galleries';
import { activeElementThroughShadow } from '../../utils/shadow-focus';

const nav = `<ki-sidebar slot="nav" label="Workspace routes" collapsible>
  <span slot="brand">Workspace</span>
  <ki-sidebar-item icon-name="house"><a href="#overview" aria-current="page">Overview</a></ki-sidebar-item>
  <ki-sidebar-item icon-name="inbox" count="3"><a href="#runs">Runs</a></ki-sidebar-item>
  <ki-sidebar-group label="Workspace"><ki-sidebar-item icon-name="settings"><a href="#settings">Settings</a></ki-sidebar-item></ki-sidebar-group>
</ki-sidebar>`;

const content = `<ki-card><strong slot="header">Runs today</strong><p>24 completed</p></ki-card>`;

export const applicationPages = [
  `
  <ki-app-shell collapse-at="600px" label="Workspace" aside>
    ${nav}
    <header slot="header"><ki-breadcrumb label="Location"><ki-breadcrumb-item href="#workspace">Workspace</ki-breadcrumb-item><ki-breadcrumb-item current>Overview</ki-breadcrumb-item></ki-breadcrumb></header>
    <h1>Overview</h1>
    ${content}
    <p slot="aside">Recent activity</p>
  </ki-app-shell>`,
  `
  <ki-app-shell collapse-at="600px" label="Workspace icon rail" collapsed>
    ${nav}
    <ki-top-nav slot="header" variant="app-bar" title="Overview"></ki-top-nav>
    ${content}
  </ki-app-shell>`,
  `
  <ki-app-shell style="inline-size:min(100%, 350px)" label="Compact workspace">
    ${nav}
    <ki-top-nav slot="header" variant="app-bar" title="Overview"></ki-top-nav>
    ${content}
    <ki-mobile-nav slot="mobile-nav" label="Primary routes">
      <ki-mobile-nav-item icon-name="house"><a href="#overview" aria-current="page">Overview</a></ki-mobile-nav-item>
      <ki-mobile-nav-item icon-name="inbox"><a href="#runs">Runs</a></ki-mobile-nav-item>
    </ki-mobile-nav>
  </ki-app-shell>`,
];

export default {
  width: 900,
  html: `<div style="display:grid;gap:var(--ki-space-3xl)">${applicationPages.join('')}</div>`,
} satisfies VisualGallery;

export const drawerGallery = {
  width: 380,
  minHeight: 420,
  html: `<ki-app-shell>${nav}<header slot="header">Workspace</header>${content}</ki-app-shell>`,
  prepare: async (target: HTMLElement) => {
    const shell = target.querySelector('ki-app-shell');
    const trigger = () =>
      shell?.shadowRoot
        ?.querySelector('[part="mobile-trigger"]')
        ?.shadowRoot?.querySelector('button');
    await expect
      .poll(trigger, { message: 'Compact navigation trigger' })
      .toBeInstanceOf(HTMLButtonElement);
    trigger()?.click();

    // The trigger schedules a shell update. Wait for the drawer and its scrim
    // to enter the top layer before settling the fade that runs under reduced motion.
    await expect
      .poll(() =>
        shell?.shadowRoot?.querySelector('ki-drawer')?.shadowRoot?.querySelector('dialog:modal'),
      )
      .toBeInstanceOf(HTMLDialogElement);
    await settleEntryMotion();

    // Capture the drawer at rest. The keyboard contract covers drawer focus.
    const focused = activeElementThroughShadow(target.ownerDocument);
    if (focused instanceof HTMLElement) focused.blur();
    await settleFrames(2);
  },
} satisfies VisualGallery;
