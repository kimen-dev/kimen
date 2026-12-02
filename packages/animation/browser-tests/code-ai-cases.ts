import { example as agentLoop } from '../src/components/ki-scene-agent-loop/gallery.js';
import { example as callStack } from '../src/components/ki-scene-call-stack/gallery.js';
import { example as codeMorph } from '../src/components/ki-scene-code-morph/gallery.js';
import { example as sorting } from '../src/components/ki-scene-sorting/gallery.js';
import { example as tokenStream } from '../src/components/ki-scene-token-stream/gallery.js';
import { example as trace } from '../src/components/ki-scene-trace/gallery.js';

export const examples = [codeMorph, trace, callStack, sorting, tokenStream, agentLoop] as const;
