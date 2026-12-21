// @native:ki-show-more
// @spec:190-ki-show-more
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';

import { KiShowMore } from '@kimen/react-native/ki-show-more';
import { state } from './support.js';
import { compositeTests } from './composite-support.js';
import { action, first, hosts, material, styles } from './overlay-support.js';

const { overlayTheme, renderOverlay } = compositeTests('ki-show-more');

const long = 'One short line that wraps into several more lines on a narrow phone.';
const lines = (count: number) => ({
  nativeEvent: { lines: Array.from({ length: count }, () => ({})) },
});

it('S1 S2 S3 measures prose, toggles accessible state and observes silent host updates on the same component', async () => {
  const toggle = jest.fn();
  const prose = (open?: boolean) => (
    <KiShowMore
      moreLabel="Read more"
      lessLabel="Read less"
      {...(open === undefined ? {} : { open })}
      onKiToggle={toggle}
    >
      {long}
    </KiShowMore>
  );
  const view = await renderOverlay(prose());
  const measure = () =>
    first(hosts('Text').filter((node) => typeof node.props.onTextLayout === 'function'));
  await fireEvent(measure(), 'textLayout', lines(2));
  expect(screen.queryByRole('button', { name: 'Read more' })).toBeNull();
  await fireEvent(measure(), 'textLayout', lines(5));
  expect(state(action('Read more')).expanded).toBe(false);
  await fireEvent(action('Read more'), 'accessibilityTap');
  expect(state(action('Read less')).expanded).toBe(true);
  expect(toggle).toHaveBeenCalledTimes(1);
  expect(toggle).toHaveBeenCalledWith({ open: true });
  await view.rerender(overlayTheme(prose(false)));
  expect(action('Read more')).toBeEnabled();
  expect(toggle).toHaveBeenCalledTimes(1);
});

it('S4 S5 counts literal code lines and uses the selected output ink', async () => {
  const code = Array.from({ length: 8 }, (_, index) => String(index)).join('\n');
  const output = <KiShowMore variant="code">{code}</KiShowMore>;
  const view = await renderOverlay(output);
  expect(action('Show all 8 lines')).toBeEnabled();
  const codeView = () => screen.getByText(/^0\s+1/u);
  const region = () => screen.getByLabelText('Code preview');
  expect(region().props.horizontal).toBe(true);
  expect(codeView().props.accessibilityLabel).toBeUndefined();
  expect(codeView().props.children).toBe(code.split('\n').slice(0, 6).join('\n'));
  expect(styles(region()).borderWidth).toBeGreaterThan(0);
  expect(styles(region()).borderRadius).toBeGreaterThan(0);
  const color = styles(codeView()).color;
  await view.rerender(overlayTheme(output, { theme: material, scheme: 'dark' }));
  expect(styles(codeView()).color).not.toBe(color);
  await fireEvent.press(action('Show all 8 lines'));
  expect(codeView()).toHaveTextContent(/7$/u);
});
