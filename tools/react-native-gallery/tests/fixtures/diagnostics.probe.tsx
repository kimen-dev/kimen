import { expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import { useEffect } from 'react';
import { Text } from 'react-native';

function DiagnosticFixture() {
  useEffect(() => {
    console.warn('probe render warning');
    console.error('probe render error');
  }, []);
  return <Text>Fixture rendered</Text>;
}

it('reports diagnostics from a successful fixture render', async () => {
  await render(<DiagnosticFixture />);
  expect(screen.getByText('Fixture rendered')).toBeVisible();
});
