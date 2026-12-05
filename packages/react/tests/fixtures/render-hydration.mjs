import { createRequire, registerHooks } from 'node:module';
import { resolve } from 'node:path';

// The Node renderer and Vite browser resolve the same peer installation.
const peerRoot = process.env['KIMEN_REACT_TEST_PEER_ROOT'];
if (peerRoot) {
  const peer = createRequire(resolve(peerRoot, 'package.json'));
  const paths = new Map(
    ['react', 'react-dom/server'].map((specifier) => [specifier, peer.resolve(specifier)]),
  );
  registerHooks({
    resolve(specifier, context, nextResolve) {
      return nextResolve(paths.get(specifier) ?? specifier, context);
    },
  });
}

const [
  { version },
  { renderToString },
  { hydrationScene },
  { KiCard },
  { KiAvatar },
  { KiEmptyState },
] = await Promise.all([
  import('react'),
  import('react-dom/server'),
  import('./hydration-scene.ts'),
  import('../../dist/ki-card.js'),
  import('../../dist/ki-avatar.js'),
  import('../../dist/ki-empty-state.js'),
]);

process.stdout.write(
  JSON.stringify({
    version,
    markup: renderToString(hydrationScene({ KiCard, KiAvatar, KiEmptyState }, 'initial')),
  }),
);
