// @spec:277-react-native-foundation
import { execFileSync } from 'node:child_process';
import { it } from '@jest/globals';

function verify(check: 'contract' | 'inventory' | 'shared') {
  execFileSync(process.execPath, [
    require.resolve('./fixtures/native-foundation-evidence.mjs'),
    check,
  ]);
}

it('S1 generates the toggle callback contract and excludes browser-only members', () => {
  verify('contract');
});

it('S2 rejects missing implementations and exported prop drift', () => {
  verify('inventory');
}, 15000);

it('S9 rejects browser dependencies in a native helper import graph', () => {
  verify('shared');
}, 15000);
