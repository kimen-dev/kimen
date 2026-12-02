import { defineCustomElement as define_flow } from '../dist/components/ki-scene-flow.js';
import { definition as flow } from '../src/scenes/flow.js';
import profile_flow from './fixtures/references/flow/two-yes-steps/profile.json';
import input_flow from './fixtures/references/flow/two-yes-steps/spec.json';
import { defineCustomElement as define_cycle } from '../dist/components/ki-scene-cycle.js';
import { definition as cycle } from '../src/scenes/cycle.js';
import profile_cycle from './fixtures/references/cycle/four-stages/profile.json';
import input_cycle from './fixtures/references/cycle/four-stages/spec.json';
import { defineCustomElement as define_exchange } from '../dist/components/ki-scene-exchange.js';
import { definition as exchange } from '../src/scenes/exchange.js';
import profile_exchange from './fixtures/references/exchange/three-messages/profile.json';
import input_exchange from './fixtures/references/exchange/three-messages/spec.json';
import { defineCustomElement as define_causal_chain } from '../dist/components/ki-scene-causal-chain.js';
import { definition as causal_chain } from '../src/scenes/causal-chain.js';
import profile_causal_chain from './fixtures/references/causal-chain/four-causes/profile.json';
import input_causal_chain from './fixtures/references/causal-chain/four-causes/spec.json';
import { defineCustomElement as define_funnel } from '../dist/components/ki-scene-funnel.js';
import { definition as funnel } from '../src/scenes/funnel.js';
import profile_funnel from './fixtures/references/funnel/four-stages/profile.json';
import input_funnel from './fixtures/references/funnel/four-stages/spec.json';

export const cases = [
  {
    descriptor: flow.descriptor,
    input: input_flow,
    define: define_flow,
    profile: profile_flow,
    directory: './fixtures/references/flow/two-yes-steps',
  },
  {
    descriptor: cycle.descriptor,
    input: input_cycle,
    define: define_cycle,
    profile: profile_cycle,
    directory: './fixtures/references/cycle/four-stages',
  },
  {
    descriptor: exchange.descriptor,
    input: input_exchange,
    define: define_exchange,
    profile: profile_exchange,
    directory: './fixtures/references/exchange/three-messages',
  },
  {
    descriptor: causal_chain.descriptor,
    input: input_causal_chain,
    define: define_causal_chain,
    profile: profile_causal_chain,
    directory: './fixtures/references/causal-chain/four-causes',
  },
  {
    descriptor: funnel.descriptor,
    input: input_funnel,
    define: define_funnel,
    profile: profile_funnel,
    directory: './fixtures/references/funnel/four-stages',
  },
];
