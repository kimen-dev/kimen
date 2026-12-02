import { expect, it } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { Pressable, Text } from 'react-native';

import { KiAlert } from '@kimen/react-native/ki-alert';
import { KiDialog } from '@kimen/react-native/ki-dialog';
import { KiDrawer } from '@kimen/react-native/ki-drawer';
import { KiPopover } from '@kimen/react-native/ki-popover';
import { KiToast } from '@kimen/react-native/ki-toast';
import { tokens as alertMaterial } from '@kimen/react-native/theme/material3/ki-alert';
import { tokens as dialogMaterial } from '@kimen/react-native/theme/material3/ki-dialog';
import { tokens as drawerMaterial } from '@kimen/react-native/theme/material3/ki-drawer';
import { tokens as popoverMaterial } from '@kimen/react-native/theme/material3/ki-popover';
import { tokens as toastMaterial } from '@kimen/react-native/theme/material3/ki-toast';
import { tokens as alert } from '@kimen/react-native/theme/onmars/ki-alert';
import { tokens as dialog } from '@kimen/react-native/theme/onmars/ki-dialog';
import { tokens as drawer } from '@kimen/react-native/theme/onmars/ki-drawer';
import { tokens as popover } from '@kimen/react-native/theme/onmars/ki-popover';
import { tokens as toast } from '@kimen/react-native/theme/onmars/ki-toast';
import {
  first as firstHost,
  hosts,
  layout,
  measureFrames,
  overlayTests,
  styles,
} from './overlay-support.js';

const { renderOverlay } = overlayTests(
  [alert, alertMaterial],
  [dialog, dialogMaterial],
  [drawer, drawerMaterial],
  [popover, popoverMaterial],
  [toast, toastMaterial],
);
const slot = (name: string) => (
  <>
    Archive {name} now?
    <Pressable accessibilityRole="button" accessibilityLabel="Keep draft">
      <Text>Keep draft</Text>
    </Pressable>
    Items remaining: {2}
  </>
);

const components = [
  ['alert', (body: ReactNode) => <KiAlert>{body}</KiAlert>],
  [
    'dialog',
    (body: ReactNode) => (
      <KiDialog open heading="Archive">
        {body}
      </KiDialog>
    ),
  ],
  [
    'drawer',
    (body: ReactNode) => (
      <KiDrawer open heading="Archive">
        {body}
      </KiDrawer>
    ),
  ],
  [
    'popover',
    (body: ReactNode) => (
      <KiPopover open for={<Pressable accessibilityLabel="Archive" />}>
        {body}
      </KiPopover>
    ),
  ],
  ['toast', (body: ReactNode) => <KiToast duration={0}>{body}</KiToast>],
] as const;

it.each(components)(
  'finding 1 wraps adjacent text in %s without wrapping the authored action',
  async (name, component) => {
    if (name === 'popover') measureFrames([40, 100, 40, 20], [0, 0, 320, 600]);
    await renderOverlay(component(slot('Report')));
    if (name === 'popover') {
      const panel = firstHost(hosts('View').filter((node) => styles(node).boxShadow !== undefined));
      await fireEvent(panel, 'layout', layout(150, 100));
    }
    const first = screen.getByText('Archive Report now?');
    const second = screen.getByText('Items remaining: 2');
    expect(first.type).toBe('Text');
    expect(second.type).toBe('Text');
    expect(first).not.toBe(second);
    expect(first.queryAll((node) => node.props.accessibilityLabel === 'Keep draft')).toHaveLength(
      0,
    );
    expect(screen.getByRole('button', { name: 'Keep draft' })).toBeOnTheScreen();
  },
);
