// @spec:309-web-ssr-progressive-enhancement
// @spec:122-ki-tree
// @spec:120-ki-rating
// @spec:172-anchor-button-classes
import { commands } from 'vitest/browser';
import { expect, it } from 'vitest';

import type {
  BooleanFixtureResult,
  FormFixture,
  FormFixtureResult,
  SsrMode,
} from '../scripts/ssr-fixtures';

declare module 'vitest/browser' {
  interface BrowserCommands {
    ssrForm: (mode: SsrMode, contract: FormFixture) => Promise<FormFixtureResult>;
    ssrBooleans: (mode: SsrMode) => Promise<BooleanFixtureResult>;
    ssrNativeSubmit: () => Promise<{
      sentinel: string | null;
      rounded: boolean;
      values: [string, string][];
      errors: string[];
    }>;
  }
}

const formFixture = {
  ready: '#script-sentinel[data-ready]',
  nested: 'ki-alert ki-icon',
  form: '#native-form',
  text: '[data-ssr-text]',
  check: '[data-ssr-check]',
};

it.each([
  ['disabled', 'form'],
  ['delayed', 'form'],
  ['normal', 'form'],
  ['delayed', 'form-direct'],
] as const)('S17: native form state in %s mode (%s)', async (mode, name) => {
  const result = await commands.ssrForm(mode, { name, ...formFixture });
  expect(result.field).toEqual({
    sameNode: true,
    focused: true,
    value: 'Early edit',
    selection: [1, 5],
  });
  expect(result.checkbox).toEqual({ sameNode: true, checked: true });
  expect(result.values).toEqual([
    ['topic', 'Early edit'],
    ['updates', 'yes'],
  ]);
  expect(result.inert).toBe(mode === 'normal' ? 'Enhanced' : 'Awaiting enhancement');
  expect(result.sameNested).toBe(true);
  expect(result.errors).toEqual([]);
});

it('S17: the delayed harness detects an intentional late overwrite', async () => {
  const result = await commands.ssrForm('delayed', { name: 'form-late-overwrite', ...formFixture });
  expect(result.field.value).toBe('Late overwrite');
  expect(result.values).toContainEqual(['topic', 'Late overwrite']);
  expect(result.errors).toEqual([]);
});

it('S11: clicking the styled native submitter sends the edited fields without scripts', async () => {
  expect(await commands.ssrNativeSubmit()).toEqual({
    sentinel: 'Awaiting enhancement',
    rounded: true,
    values: [
      ['topic', 'Early edit'],
      ['updates', 'yes'],
      ['intent', 'save'],
    ],
    errors: [],
  });
});

it('S19: DSD and the lazy runtime agree on false, empty, absent and default-true', async () => {
  for (const mode of ['disabled', 'normal'] as const) {
    expect(await commands.ssrBooleans(mode)).toEqual({
      disabled: [false, true, false],
      dismissible: [true, false],
      dismiss: { name: 'Dismiss', focusable: mode === 'normal' },
      errors: [],
    });
  }
});

declare module 'vitest/browser' {
  interface BrowserCommands {
    ssrCssExperiment: (
      fixture: 'inline' | 'linked',
      mode: 'disabled' | 'normal',
    ) => Promise<{
      cold: {
        appearance: string[];
        inlineStyles: number;
        links: number;
        parserMs: number;
        shadowRequests: number[];
      };
      warm: {
        appearance: string[];
        inlineStyles: number;
        links: number;
        parserMs: number;
        shadowRequests: number[];
      };
      errors: string[];
    }>;
  }
}

it('S16: records cold and cached shadow stylesheet behavior on the repeated control', async () => {
  const inline = await commands.ssrCssExperiment('inline', 'disabled');
  const inlineUpgraded = await commands.ssrCssExperiment('inline', 'normal');
  const linked = await commands.ssrCssExperiment('linked', 'disabled');
  const linkedUpgraded = await commands.ssrCssExperiment('linked', 'normal');
  expect(inline.cold.inlineStyles).toBeGreaterThan(0);
  expect(linked.cold.links).toBeGreaterThan(0);
  expect(inline.cold.appearance).toEqual(inlineUpgraded.cold.appearance);
  expect(inline.errors).toEqual([]);
  expect(inlineUpgraded.errors).toEqual([]);
  // The linked alternative is evidence for a later delivery decision.
  console.info('Shadow CSS comparison', { inline, inlineUpgraded, linked, linkedUpgraded });
});

declare module 'vitest/browser' {
  interface BrowserCommands {
    ssrTable: () => Promise<{
      tree: string;
      styled: boolean;
      sentinel: string | null;
      errors: string[];
    }>;
  }
}

it('S16: the HTTP settings response exposes a styled native table without scripts', async () => {
  const result = await commands.ssrTable();
  expect(result.tree).toContain('columnheader "Setting"');
  expect(result.tree).toContain('cell "Language"');
  expect(result.styled).toBe(true);
  expect(result.sentinel).toBe('Awaiting enhancement');
  expect(result.errors).toEqual([]);
});

declare module 'vitest/browser' {
  interface BrowserCommands {
    ssrOpenDialog: (mode: 'disabled' | 'delayed', name?: string) => Promise<string[]>;
    ssrDisabledCheckboxGroup: (mode: 'disabled' | 'delayed') => Promise<string[]>;
    ssrDateInvokers: (name: string) => Promise<unknown>;
    ssrExpandedTree: (name: string) => Promise<unknown>;
    ssrScopedSelectValidity: () => Promise<unknown>;
    ssrVisibleInitialStates: (name: string, shown: string[], hidden: string[]) => Promise<string[]>;
  }
}

it.each(['disabled', 'delayed'] as const)(
  'S16: an open dialog has a readable fallback in %s mode',
  async (mode) => {
    expect(await commands.ssrOpenDialog(mode)).toEqual([]);
  },
);

declare module 'vitest/browser' {
  interface BrowserCommands {
    ssrTableVariants: (mode: 'disabled' | 'delayed') => Promise<{
      first: { busy: string | null; spacing: string; controls: number };
      upgraded: boolean;
      errors: string[];
    }>;
  }
}

it.each(['disabled', 'delayed'] as const)(
  'S16: native tables preserve authored rows in %s mode',
  async (mode) => {
    expect(await commands.ssrTableVariants(mode)).toEqual({
      first: { busy: 'true', spacing: '0px', controls: 0 },
      upgraded: mode === 'delayed',
      errors: [],
    });
  },
);

interface ValidationPaint {
  variantPaint: boolean[];
  corrections: (string | null)[];
  inputPaint: boolean;
  checkboxPaint: boolean;
  groupPaint: boolean;
  textareaPaint: boolean;
  selectPaint: boolean;
}

declare module 'vitest/browser' {
  interface BrowserCommands {
    ssrValidation: (mode: 'disabled' | 'delayed') => Promise<{
      first: ValidationPaint;
      upgraded: ValidationPaint | null;
      errors: string[];
    }>;
  }
}

it.each(['disabled', 'delayed'] as const)(
  'S16: authored validation is visible and described in %s mode',
  async (mode) => {
    const validPresentation = {
      corrections: [
        'Correct topic',
        'Accept updates',
        'Select an option',
        'Correct the notes',
        'Check this setting',
        'Choose another country',
        'Change your plan',
      ],
      variantPaint: [true, true, true, true],
      inputPaint: true,
      checkboxPaint: true,
      groupPaint: true,
      textareaPaint: true,
      selectPaint: true,
    };
    expect(await commands.ssrValidation(mode)).toEqual({
      first: validPresentation,
      upgraded: mode === 'delayed' ? validPresentation : null,
      errors: [],
    });
  },
);

declare module 'vitest/browser' {
  interface BrowserCommands {
    ssrTranscript: () => Promise<{
      initialBusy: string | null;
      requests: number;
      errors: string[];
    }>;
  }
}

it('S16: a sourced transcript loads its cues only after upgrade', async () => {
  expect(await commands.ssrTranscript()).toEqual({ initialBusy: 'true', requests: 1, errors: [] });
});

it.each(['dialog-scoped', 'dialog-mixed'])(
  'S16: %s exposes the authored footer without scripts',
  async (name) => {
    expect(await commands.ssrOpenDialog('disabled', name)).toEqual([]);
  },
);

it('S16: authored Search results are visible in docked and fullscreen first paint', async () => {
  expect(
    await commands.ssrVisibleInitialStates(
      'initial-search',
      [
        '#docked-search [part="view"]',
        '#full-search [part="view"]',
        'a[href="/account"]',
        'a[href="/privacy"]',
      ],
      [],
    ),
  ).toEqual([]);
});

it('S16: only the active toast is visible before registration', async () => {
  expect(
    await commands.ssrVisibleInitialStates(
      'initial-toaster',
      ['ki-toast:not([queued]) [part="toast"]'],
      ['ki-toast[queued]'],
    ),
  ).toEqual([]);
});

it.each(['disabled', 'delayed'] as const)(
  'S19: owned disabled checkbox options stay out of tab order in %s mode',
  async (mode) => {
    expect(await commands.ssrDisabledCheckboxGroup(mode)).toEqual([]);
  },
);

declare module 'vitest/browser' {
  interface BrowserCommands {
    ssrOpenDrawer: (mode: 'disabled' | 'delayed', modal: boolean) => Promise<string[]>;
  }
}

it.each([
  ['disabled', true],
  ['disabled', false],
  ['delayed', true],
  ['delayed', false],
] as const)('S16: an open drawer is readable in %s mode (modal: %s)', async (mode, modal) => {
  expect(await commands.ssrOpenDrawer(mode, modal)).toEqual([]);
});

declare module 'vitest/browser' {
  interface BrowserCommands {
    ssrTextarea: (
      mode: 'disabled' | 'delayed',
      name: 'textarea' | 'prompt-input',
    ) => Promise<{
      initial: string[];
      edited: {
        sameNode: boolean;
        focused: boolean;
        value: string;
        selection: number[];
        submitted: FormDataEntryValue | null;
      } | null;
      errors: string[];
    }>;
  }
}

it.each([
  ['textarea', 'disabled'],
  ['textarea', 'delayed'],
  ['prompt-input', 'disabled'],
  ['prompt-input', 'delayed'],
] as const)('S17: a saved %s value remains editable in %s mode', async (name, mode) => {
  expect(await commands.ssrTextarea(mode, name)).toEqual({
    initial: ['Original notes', '\n\t '],
    edited:
      mode === 'delayed'
        ? {
            sameNode: true,
            focused: true,
            value: 'Early edit',
            selection: [1, 5],
            submitted: 'Early edit',
          }
        : null,
    errors: [],
  });
});

declare module 'vitest/browser' {
  interface BrowserCommands {
    ssrAnchoredOverlays: (mode: 'disabled' | 'delayed') => Promise<string[]>;
  }
}

it.each(['disabled', 'delayed'] as const)(
  'S16: initially open anchored overlays are readable in %s mode',
  async (mode) => {
    expect(await commands.ssrAnchoredOverlays(mode)).toEqual([]);
  },
);

declare module 'vitest/browser' {
  interface BrowserCommands {
    ssrFieldsets: (mode: 'disabled' | 'delayed') => Promise<{
      first: { disabled: boolean; invalid: string | null; correction: string | null }[];
      upgraded: { disabled: boolean; invalid: string | null; correction: string | null }[] | null;
      errors: string[];
    }>;
  }
}

it.each(['disabled', 'delayed'] as const)(
  'S16: native fieldset rules govern shadow inputs in %s mode',
  async (mode) => {
    const expected = [
      ...Array.from({ length: 4 }, () => ({ disabled: true, invalid: 'false', correction: null })),
      { disabled: false, invalid: 'true', correction: 'Correct legend input' },
      { disabled: false, invalid: 'true', correction: 'Correct legend checkbox' },
    ];
    expect(await commands.ssrFieldsets(mode)).toEqual({
      first: expected,
      upgraded: mode === 'delayed' ? expected : null,
      errors: [],
    });
  },
);

it('S19: scoped Select leaves native validity alone until shadow adoption', async () => {
  expect(await commands.ssrScopedSelectValidity()).toEqual({
    before: { valid: true, nativeValid: true, values: [['profile', 'Saved']] },
    after: { form: true, select: true },
    cleared: false,
    errors: [],
  });
});

it.each(['date-invokers-scoped', 'date-invokers-mixed'])(
  'S19: both native date-picker invokers retain local popup targets in %s',
  async (name) => {
    expect(await commands.ssrDateInvokers(name)).toEqual({
      before: [true, true],
      after: [true, true],
      errors: [],
    });
  },
);

it.each(['expanded-tree-dsd', 'expanded-tree-scoped', 'expanded-tree-mixed'])(
  'S13: the open branch exposes its named row and child links without scripts in %s',
  async (name) => {
    expect(await commands.ssrExpandedTree(name)).toEqual({
      expanded: 'true',
      ownsGroup: true,
      childLinks: ['/overview', '/settings'],
      errors: [],
    });
  },
);

declare module 'vitest/browser' {
  interface BrowserCommands {
    ssrAlertDismiss: () => Promise<{ skipped: boolean; focused: boolean; errors: string[] }>;
  }
}

it('S19: Dismiss leaves the tab order until its original action works', async () => {
  expect(await commands.ssrAlertDismiss()).toEqual({ skipped: true, focused: true, errors: [] });
});

declare module 'vitest/browser' {
  interface BrowserCommands {
    ssrEarlyNativeControls: () => Promise<unknown>;
  }
}

it('S17: edited native component fields retain their nodes, state and form values on upgrade', async () => {
  expect(await commands.ssrEarlyNativeControls()).toEqual({
    before: [],
    after: [
      ['updates', 'yes'],
      ['topic', 'Early edit'],
      ['region', 'eu'],
      ['choice', 'two'],
    ],
    reset: [
      ['notify', 'on'],
      ['topic', 'Original'],
      ['region', 'us'],
      ['choice', 'one'],
    ],
    same: [true, true, true, true, true],
    focused: true,
    selection: [1, 5],
    checked: [true, false, true],
    errors: [],
  });
});

declare module 'vitest/browser' {
  interface BrowserCommands {
    ssrRatingUpgrade: (name: string) => Promise<{
      same: boolean;
      checked: boolean;
      submitted: FormDataEntryValue | null;
      reset: FormDataEntryValue | null;
      errors: string[];
    }>;
  }
}

it.each(['rating-dsd', 'rating-scoped'])(
  'S17, S10, S12: Rating keeps the native choice through upgrade and submits it in %s',
  async (name) => {
    expect(await commands.ssrRatingUpgrade(name)).toEqual({
      same: true,
      checked: true,
      submitted: '3',
      reset: '2',
      errors: [],
    });
  },
);
