import { readFileSync, writeFileSync } from 'node:fs';

const file = new URL('../../vue/src/ki-dialog.ts', import.meta.url);
const source = readFileSync(file, 'utf8');
const normalized = source.replace(
  "from '@stencil/vue-output-target/runtime'",
  "from './dialog-container.js'",
);
if (normalized !== source) writeFileSync(file, normalized);
