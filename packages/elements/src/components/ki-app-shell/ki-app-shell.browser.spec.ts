// @spec:223-ki-app-shell
import '../../../icons/house.js';
import '../../../icons/inbox.js';
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { defineAllComponents } from '../../../browser-tests/all-components';
import { expectAccessible } from '../../../browser-tests/axe';
import { expectFocused } from '../../../browser-tests/release-focus';

const fixture = document.createElement('div');
const style = document.createElement('style');
const { emulateReducedMotion } = commands as unknown as {
  emulateReducedMotion: (mode: 'reduce' | null) => Promise<void>;
};

beforeAll(() => {
  defineAllComponents();
  style.textContent = tokensCss;
  document.head.append(style);
  document.body.append(fixture);
});

afterEach(() => {
  fixture.replaceChildren();
});

afterAll(() => {
  fixture.remove();
  style.remove();
});

function mount({
  width = 900,
  collapseAt = '760px',
  aside = false,
  asideContent,
  mobile = false,
  connect = true,
}: {
  width?: number;
  collapseAt?: string;
  aside?: boolean;
  asideContent?: boolean;
  mobile?: boolean;
  connect?: boolean;
} = {}) {
  const shell = document.createElement('ki-app-shell');
  shell.style.inlineSize = `${String(width)}px`;
  shell.collapseAt = collapseAt;
  shell.aside = aside;
  shell.innerHTML = `
    <header slot="header">Workspace</header>
    <ki-sidebar slot="nav" label="Workspace routes" collapsible>
      <ki-sidebar-item icon-name="house"><a href="#overview">Overview</a></ki-sidebar-item>
      <ki-sidebar-item icon-name="inbox"><a href="#runs">Runs</a></ki-sidebar-item>
    </ki-sidebar>
    <main id="overview" tabindex="-1"><h1>Overview</h1></main>
    ${(asideContent ?? aside) ? '<p slot="aside">Recent activity</p>' : ''}
    ${mobile ? '<ki-mobile-nav slot="mobile-nav" label="Primary routes"><ki-mobile-nav-item icon-name="house"><a href="#overview">Home</a></ki-mobile-nav-item></ki-mobile-nav>' : ''}
  `;
  if (connect) fixture.append(shell);
  return shell;
}

const trigger = () => page.getByRole('button', { name: 'Navigation', exact: true });
const drawer = () => page.getByRole('dialog', { name: 'Navigation', exact: true });

function expectFocus(control: ReturnType<typeof page.getByRole>) {
  // The document reports a shadow host as active even when the control has focus.
  return expect.poll(() => control.element().matches(':focus')).toBe(true);
}

it('S1 reflects a user collapse, keeps destinations available and accepts silent writes', async () => {
  const shell = mount();
  const changed = vi.fn();
  shell.addEventListener('ki-app-shell-change', changed);

  await page.getByRole('button', { name: 'Collapse sidebar' }).click();
  await expect.element(shell).toHaveAttribute('collapsed');
  await expect.element(page.getByRole('link', { name: 'Runs' })).toBeVisible();
  expect(changed).toHaveBeenCalledTimes(1);
  expect((changed.mock.calls[0]?.[0] as CustomEvent).detail).toEqual({ collapsed: true });

  shell.collapsed = false;
  await expect.element(page.getByRole('button', { name: 'Collapse sidebar' })).toBeVisible();
  expect(changed).toHaveBeenCalledTimes(1);
});

it.each(['authored', 'fallback'])(
  'S2 sends keyboard focus to the %s main landmark through the skip link',
  async (kind) => {
    const before = document.createElement('input');
    fixture.append(before);
    const shell = mount({ connect: false });
    if (kind === 'fallback') shell.querySelector('main')?.remove();
    fixture.append(shell);
    await expect.element(page.getByRole('navigation', { name: 'Workspace routes' })).toBeVisible();
    before.focus();

    await userEvent.tab();
    await expectFocus(page.getByRole('link', { name: 'Skip to main content' }));
    await userEvent.keyboard('{Enter}');
    await expectFocus(page.getByRole('main'));
  },
);

it('S6 keeps the built-in onmars header on the 56px scale', async () => {
  const shell = mount({ connect: false });
  shell.setAttribute('data-ki-theme', 'onmars');
  shell.querySelector('[slot="header"]')?.remove();
  fixture.append(shell);
  const height = () =>
    shell.shadowRoot?.querySelector('[part="header"]')?.getBoundingClientRect().height ?? 0;
  const rootFont = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
  await expect.poll(height).toBeCloseTo(rootFont * 3.5 + 1);
});

it('S3 exposes one banner, named navigation, main and complementary region', async () => {
  mount({ aside: true });
  await expect.element(page.getByRole('banner')).toHaveTextContent('Workspace');
  await expect.element(page.getByRole('navigation', { name: 'Workspace routes' })).toBeVisible();
  await expect.element(page.getByRole('main')).toHaveTextContent('Overview');
  await expect.element(page.getByRole('complementary', { name: 'Related content' })).toBeVisible();
  await expectAccessible(fixture);
});

it.each(['', 'aria-label="Incidents"', 'aria-labelledby="activity-title"'])(
  'S3 names an authored aside using its name or the shell fallback (%s)',
  async (name) => {
    const shell = mount({ aside: true, connect: false });
    shell.asideLabel = 'Activity';
    shell.querySelector('[slot="aside"]')?.remove();
    shell.insertAdjacentHTML(
      'beforeend',
      `<aside slot="aside" ${name}><h2 id="activity-title">Latest incidents</h2></aside>`,
    );
    fixture.append(shell);
    const landmark = page.getByRole('complementary');
    await expect
      .element(landmark)
      .toHaveAccessibleName(
        name.startsWith('aria-labelledby') ? 'Latest incidents' : name ? 'Incidents' : 'Activity',
      );
    expect(landmark.all()).toHaveLength(1);
    if (!name) {
      shell.asideLabel = 'More activity';
      await expect.element(landmark).toHaveAccessibleName('More activity');
      shell.querySelector('aside')?.setAttribute('aria-label', 'New author name');
      shell.asideLabel = 'From the shell';
      await expect.element(landmark).toHaveAccessibleName('New author name');
    }
  },
);

it('S4 mounts a narrow shell with no intermediate desktop navigation', async () => {
  const shell = mount({ width: 380, connect: false });
  const root = shell.shadowRoot;
  if (!root) throw new Error('Shell has no shadow root');
  const rendered: Node[] = [];
  const observer = new MutationObserver((records) => {
    rendered.push(...records.flatMap((record) => [...record.addedNodes, ...record.removedNodes]));
  });
  observer.observe(root, { subtree: true, childList: true });
  try {
    fixture.append(shell);
    await expect.element(trigger()).toBeVisible();
    expect(
      rendered.some(
        (node) =>
          node instanceof Element &&
          (node.matches('[part="navigation"]') || node.querySelector('[part="navigation"]')),
      ),
    ).toBe(false);
  } finally {
    observer.disconnect();
  }
});

it('S4 projects compact routes into a modal drawer with a working keyboard loop', async () => {
  const shell = mount({ width: 380 });
  const sidebar = shell.querySelector('ki-sidebar');
  await trigger().click();
  await expect.element(drawer()).toBeVisible();
  expect(shell.querySelector('ki-sidebar')).toBe(sidebar);
  const runs = page.getByRole('link', { name: 'Runs' });
  await expect.element(runs).toBeVisible();
  // A drawer has no icon rail, so the sidebar offers no control to fold it.
  const overview = page.getByRole('link', { name: 'Overview' });
  await expectFocused(overview);
  await userEvent.tab();
  await expectFocused(runs);
  await userEvent.tab();
  const close = page.getByRole('button', { name: 'Close navigation' });
  await expectFocus(close);
  await userEvent.tab();
  await expectFocused(overview);
});

it('S5 restores focus to the trigger on Escape', async () => {
  mount({ width: 380 });
  await trigger().click();
  await expect.element(drawer()).toBeVisible();
  await userEvent.keyboard('{Escape}');
  await expect.element(drawer()).not.toBeInTheDocument();
  await expectFocus(trigger());
  await expect.element(trigger()).toHaveAttribute('aria-expanded', 'false');
});

it('S5 returns focus to the trigger after navigation opened during a resize', async () => {
  const shell = mount();
  const runs = page.getByRole('link', { name: 'Runs' });
  await expect.element(runs).toBeVisible();
  (runs.element() as HTMLElement).focus();
  shell.style.inlineSize = '380px';
  await expect.element(drawer()).toBeVisible();
  await expectFocused(runs);

  await userEvent.keyboard('{Escape}');

  await expect.element(drawer()).not.toBeInTheDocument();
  await expectFocus(trigger());
  await expect.element(trigger()).toHaveAttribute('aria-expanded', 'false');
});

it('S6 inherits a reassigned base surface token', async () => {
  const shell = mount();
  const theme = document.documentElement.style;
  const previous = theme.getPropertyValue('--ki-surface-base');
  try {
    await emulateReducedMotion('reduce');
    theme.setProperty('--ki-surface-base', 'rgb(25, 45, 70)');
    await expect.poll(() => getComputedStyle(shell).backgroundColor).toBe('rgb(25, 45, 70)');
  } finally {
    theme.setProperty('--ki-surface-base', previous);
    await emulateReducedMotion(null);
  }
});

it('S7 uses the container breakpoint and shows the supplied mobile navigation', async () => {
  const shell = mount({ collapseAt: '560px', width: 560, mobile: true });
  const desktop = page.getByRole('navigation', { name: 'Workspace routes' });
  await expect.element(desktop).toBeVisible();
  const sidebar = desktop.element();
  shell.style.inlineSize = '559px';
  await expect.element(page.getByRole('navigation', { name: 'Primary routes' })).toBeVisible();
  // The sidebar remains mounted in the closed drawer. The link Tab path
  // below proves that closed, forwarded slot content stays out of reach.
  await expect.poll(() => sidebar.checkVisibility()).toBe(false);
  const after = document.createElement('input');
  fixture.append(after);
  const skip = page.getByRole('link', { name: 'Skip to main content' });
  (skip.element() as HTMLElement).focus();
  await userEvent.tab();
  await expectFocus(trigger());
  await userEvent.tab();
  await expectFocused(page.getByRole('link', { name: 'Home' }));
  await userEvent.tab();
  await expectFocused(after);
  await userEvent.tab({ shift: true });
  await expectFocused(page.getByRole('link', { name: 'Home' }));
  shell.style.inlineSize = '560px';
  await expectFocused(page.getByRole('link', { name: 'Overview' }));
});

it('S8 keeps authored native links and a functional skip target in an unenhanced document', async () => {
  const frame = document.createElement('iframe');
  frame.title = 'Static application';
  frame.sandbox.add('allow-same-origin');
  // Resolve the authored fragment in the sandboxed document, not the runner's URL.
  frame.srcdoc = `<!doctype html><html lang="en"><title>Workspace</title><base href="about:srcdoc">
    <ki-app-shell>
      <a slot="skip" href="#content">Skip to content</a>
      <header slot="header">Workspace</header>
      <nav slot="nav" aria-label="Routes"><a href="#runs">Runs</a></nav>
      <main id="content" tabindex="-1"><h1>Overview</h1><section id="runs">Runs</section></main>
    </ki-app-shell></html>`;
  const loaded = new Promise<void>((resolve) => {
    frame.addEventListener(
      'load',
      () => {
        resolve();
      },
      { once: true },
    );
  });
  try {
    fixture.append(frame);
    await loaded;
    expect(frame.contentWindow?.customElements.get('ki-app-shell')).toBeUndefined();
    const app = page.frameLocator(page.getByTitle(frame.title));
    await expect.element(app.getByRole('link', { name: 'Runs' })).toHaveAttribute('href', '#runs');
    await app.getByRole('link', { name: 'Skip to content' }).click();
    await expect.poll(() => frame.contentWindow?.location.hash).toBe('#content');
    await expect.poll(() => frame.contentDocument?.activeElement?.id).toBe('content');
  } finally {
    frame.remove();
  }
});

it('S9 keeps focus on a destination as it moves into the drawer and back', async () => {
  const shell = mount();
  const runs = page.getByRole('link', { name: 'Runs' });
  await expect.element(runs).toBeVisible();
  shell.querySelector<HTMLAnchorElement>('a[href="#runs"]')?.focus();
  shell.style.inlineSize = '380px';
  await expect.element(drawer()).toBeVisible();
  await expectFocused(runs);
  shell.style.inlineSize = '900px';
  await expect.element(drawer()).not.toBeInTheDocument();
  await expectFocused(runs);
});

it.each([
  ['authored banner', '<header slot="header">Workspace</header>'],
  ['app bar', '<ki-top-nav slot="header" variant="app-bar" title="Workspace"></ki-top-nav>'],
  ['fallback app bar', ''],
])('S3 exposes a single page banner for the %s', async (_title, header) => {
  const shell = mount({ connect: false });
  shell.querySelector('[slot="header"]')?.remove();
  shell.insertAdjacentHTML('afterbegin', header);
  fixture.append(shell);

  const banner = page.getByRole('banner');
  await expect.element(banner).toBeVisible();
  expect(banner.elements()).toHaveLength(1);
  if (header.startsWith('<header')) expect(banner.element()).toBe(shell.firstElementChild);
  else expect(banner.element().getRootNode()).toBe(shell.shadowRoot);
});

it('S3 leaves the page banner outside an embedded shell with an app bar', async () => {
  const shell = mount({ connect: false });
  shell.embedded = true;
  shell.querySelector('[slot="header"]')?.remove();
  shell.querySelector('main')?.remove();
  const banner = document.createElement('header');
  banner.textContent = 'Page banner';
  fixture.append(banner, shell);
  await expect.element(page.getByRole('navigation', { name: 'Workspace routes' })).toBeVisible();
  expect(page.getByRole('banner').elements()).toEqual([banner]);
});

const complementary = () => page.getByRole('complementary');
const part = (shell: HTMLElement, name: string) =>
  shell.shadowRoot?.querySelector<HTMLElement>(`[part="${name}"]`) ?? null;
// The region lives in the shadow tree, so its own text is empty. Read what the slot projects.
const asideText = (shell: HTMLElement) =>
  part(shell, 'aside')
    ?.querySelector('slot')
    ?.assignedNodes()
    .map((node) => node.textContent)
    .join('') ?? '';

it('S10 opens the aside region when content arrives in its slot', async () => {
  const shell = mount({ asideContent: false });
  await expect.element(page.getByRole('main')).toBeVisible();
  expect(shell.aside).toBe(false);
  expect(part(shell, 'aside')).toBeNull();

  shell.insertAdjacentHTML('beforeend', '<div slot="aside" id="panel">Incident 42</div>');

  await expect.element(page.getByRole('complementary', { name: 'Related content' })).toBeVisible();
  expect(asideText(shell)).toBe('Incident 42');
  // The application never toggled the attribute.
  expect(shell.hasAttribute('aside')).toBe(false);
});

it('S10 opens the region for an element that is moved into the aside slot', async () => {
  const shell = mount({ asideContent: false });
  const panel = document.createElement('div');
  panel.textContent = 'Moved panel';
  shell.append(panel);
  await expect.element(page.getByRole('main')).toBeVisible();
  expect(part(shell, 'aside')).toBeNull();

  panel.slot = 'aside';

  await expect.element(complementary()).toBeVisible();
  expect(asideText(shell)).toBe('Moved panel');
});

it('S11 closes the aside region when its content is removed', async () => {
  const shell = mount({ asideContent: true });
  await expect.element(complementary()).toBeVisible();

  shell.querySelector('[slot="aside"]')?.remove();

  await expect.element(complementary()).not.toBeInTheDocument();
  expect(part(shell, 'aside')).toBeNull();

  shell.insertAdjacentHTML('beforeend', '<p slot="aside">Back again</p>');
  await expect.element(complementary()).toBeVisible();
  expect(asideText(shell)).toBe('Back again');
});

it('S11 stops watching the slot once the shell leaves the document', async () => {
  const shell = mount({ asideContent: false });
  await expect.element(page.getByRole('main')).toBeVisible();
  shell.remove();
  shell.insertAdjacentHTML('beforeend', '<p slot="aside">Detached</p>');
  await new Promise((resolve) => {
    setTimeout(resolve, 50);
  });
  expect(part(shell, 'aside')).toBeNull();
});

it('S12 keeps the region open with the aside attribute and an empty slot', async () => {
  const shell = mount({ aside: true, asideContent: false });
  await expect.element(complementary()).toBeVisible();
  expect(part(shell, 'aside')).not.toBeNull();

  shell.aside = false;
  await expect.element(complementary()).not.toBeInTheDocument();

  shell.aside = true;
  shell.insertAdjacentHTML('beforeend', '<p slot="aside">Notes</p>');
  shell.aside = false;
  // Content keeps the region open when the attribute is switched off.
  await expect.element(complementary()).toBeVisible();
  expect(asideText(shell)).toBe('Notes');
});

it('S14 insets the aside with its own token and follows the content inset by default', async () => {
  const shell = mount({ aside: true });
  await expect.element(complementary()).toBeVisible();
  const aside = () => part(shell, 'aside');
  const padding = (element: HTMLElement | null) =>
    element ? getComputedStyle(element).paddingInlineStart : '';
  await expect.poll(() => padding(aside())).toBe(padding(part(shell, 'main')));
  expect(padding(aside())).not.toBe('0px');

  shell.style.setProperty('--ki-app-shell-aside-padding', '40px');

  await expect.poll(() => padding(aside())).toBe('40px');
  expect(padding(part(shell, 'main'))).not.toBe('40px');
});

it('S15 sizes the aside column with its token and keeps an empty column collapsed', async () => {
  const shell = mount({ aside: true });
  await expect.element(complementary()).toBeVisible();
  const width = () => part(shell, 'aside')?.getBoundingClientRect().width ?? 0;
  const automatic = width();

  shell.style.setProperty('--ki-app-shell-aside-size', '300px');
  await expect.poll(width).toBe(300);
  expect(automatic).not.toBe(300);

  const mainWidth = () => part(shell, 'main')?.getBoundingClientRect().width ?? 0;
  const narrowed = mainWidth();
  shell.aside = false;
  shell.querySelector('[slot="aside"]')?.remove();
  await expect.element(complementary()).not.toBeInTheDocument();
  // The configured size belongs to an open region: closing it frees the whole column.
  await expect.poll(mainWidth).toBeGreaterThan(narrowed + 200);
});

it('S16 moves the aside under the main area below the breakpoint', async () => {
  const shell = mount({ asideContent: true });
  await expect.element(complementary()).toBeVisible();
  const beside = () => {
    const main = part(shell, 'main')?.getBoundingClientRect();
    const aside = part(shell, 'aside')?.getBoundingClientRect();
    return Boolean(main && aside && aside.left >= main.right - 1);
  };
  expect(beside()).toBe(true);

  shell.style.inlineSize = '380px';

  await expect
    .poll(() => {
      const main = part(shell, 'main')?.getBoundingClientRect();
      const aside = part(shell, 'aside')?.getBoundingClientRect();
      return Boolean(main && aside && aside.top >= main.bottom - 1 && aside.left <= main.left + 1);
    })
    .toBe(true);
  await expect.element(complementary()).toBeVisible();
});

it('S15 keeps the page inside the window with 200% text and aside content', async () => {
  await page.viewport(1000, 700);
  document.documentElement.style.fontSize = '200%';
  try {
    const shell = mount({ width: 1000, asideContent: true });
    shell.style.removeProperty('inline-size');
    shell.style.setProperty('--ki-app-shell-aside-size', '18rem');
    const root = document.documentElement;
    await expect.poll(() => shell.shadowRoot?.querySelector('[part="aside"]')).toBeTruthy();
    const widths = ['navigation', 'header', 'main', 'aside'].map((name) => {
      const part = shell.shadowRoot?.querySelector(`[part="${name}"]`);
      return `${name} ${String(Math.round(part?.getBoundingClientRect().width ?? 0))}`;
    });

    expect(root.scrollWidth, widths.join(', ')).toBeLessThanOrEqual(root.clientWidth);
    const main = shell.shadowRoot?.querySelector('[part="main"]');
    expect(main?.getBoundingClientRect().width).toBeGreaterThanOrEqual(299);
  } finally {
    document.documentElement.style.removeProperty('font-size');
    await page.viewport(414, 896);
  }
});

it('S17 shows a collapsed sidebar expanded in the mobile drawer, silently', async () => {
  const shell = mount({ width: 380 });
  shell.collapsed = true;
  const changed = vi.fn();
  shell.addEventListener('ki-app-shell-change', changed);
  shell.addEventListener('ki-sidebar-change', changed);
  await trigger().click();
  await expect.element(drawer()).toBeVisible();
  const sidebar = shell.querySelector('ki-sidebar');
  const item = shell.querySelector('ki-sidebar-item');

  await expect.poll(() => item?.hasAttribute('data-rail')).toBe(false);
  expect(sidebar?.getBoundingClientRect().width).toBeGreaterThan(120);
  await expect.poll(() => sidebar?.shadowRoot?.querySelector('[part="toggle"]') ?? null).toBeNull();
  expect(shell.collapsed).toBe(true);
  expect(sidebar?.collapsed).toBe(true);

  shell.style.inlineSize = '900px';
  await expect.poll(() => item?.hasAttribute('data-rail')).toBe(true);
  await expect
    .poll(() => sidebar?.shadowRoot?.querySelector('[part="toggle"]') ?? null)
    .not.toBeNull();
  expect(changed).not.toHaveBeenCalled();
});
