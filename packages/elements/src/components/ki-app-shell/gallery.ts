import '../../../icons/house.js';
import '../../../icons/inbox.js';
import '../../../icons/settings.js';
import type { VisualGallery } from '../../../browser-tests/visual/galleries';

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
    for (let frame = 0; frame < 20; frame += 1) {
      const button = shell?.shadowRoot
        ?.querySelector('[part="mobile-trigger"]')
        ?.shadowRoot?.querySelector('button');
      if (button) {
        button.click();
        return;
      }
      await new Promise<number>((resolve) => {
        requestAnimationFrame(resolve);
      });
    }
    throw new Error('The compact navigation trigger did not render.');
  },
} satisfies VisualGallery;
