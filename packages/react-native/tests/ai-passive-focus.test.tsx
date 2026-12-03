import { afterEach, expect, it, jest } from '@jest/globals';
import { screen } from '@testing-library/react-native';
import { Platform } from 'react-native';
import { KiCodeBlock } from '@kimen/react-native/ki-code-block';
import { KiContextMeter } from '@kimen/react-native/ki-context-meter';
import { KiPlan } from '@kimen/react-native/ki-plan';
import { tokens as code } from '@kimen/react-native/theme/onmars/ki-code-block';
import { tokens as meter } from '@kimen/react-native/theme/onmars/ki-context-meter';
import { tokens as plan } from '@kimen/react-native/theme/onmars/ki-plan';
import { tokens as step } from '@kimen/react-native/theme/onmars/ki-plan-step';
import { first, hosts, renderThemed } from './support.js';

const options = { groups: [code, meter, plan, step] };

afterEach(() => {
  jest.restoreAllMocks();
});

it.each([
  ['Context used', <KiContextMeter used={10} max={100} />],
  ['Plan progress', <KiPlan steps={[{ text: 'Read', state: 'done' }]} />],
  ['Code', <KiCodeBlock copyable={false}>source</KiCodeBlock>],
])(
  'keeps Android hardware focus off the passive %s accessibility node',
  async (name, component) => {
    jest.replaceProperty(Platform, 'OS', 'android');
    await renderThemed(component, options);
    const passive = screen.getByLabelText(name);
    expect(passive.props.accessible).not.toBe(true);
    expect(passive.props).toMatchObject({
      screenReaderFocusable: true,
      importantForAccessibility: 'yes',
      focusable: false,
    });
    const control =
      name === 'Code'
        ? first(hosts('RCTScrollView'))
        : screen.queryByRole('button', { name: 'Context used: 10%' });
    if (control) expect(control.props.focusable).toBe(true);
  },
);
