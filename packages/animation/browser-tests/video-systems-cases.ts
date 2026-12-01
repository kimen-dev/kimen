import { defineCustomElement as defineTitleCard } from '../dist/components/ki-scene-title-card.js';
import profileTitleCard from './fixtures/references/title-card/card/profile.json';
import inputTitleCard from './fixtures/references/title-card/card/spec.json';
import { defineCustomElement as defineLowerThird } from '../dist/components/ki-scene-lower-third.js';
import profileLowerThird from './fixtures/references/lower-third/card/profile.json';
import inputLowerThird from './fixtures/references/lower-third/card/spec.json';
import { defineCustomElement as defineUiWalkthrough } from '../dist/components/ki-scene-ui-walkthrough.js';
import profileUiWalkthrough from './fixtures/references/ui-walkthrough/card/profile.json';
import inputUiWalkthrough from './fixtures/references/ui-walkthrough/card/spec.json';
import { defineCustomElement as defineAgents } from '../dist/components/ki-scene-agents.js';
import profileAgents from './fixtures/references/agents/card/profile.json';
import inputAgents from './fixtures/references/agents/card/spec.json';
import { defineCustomElement as defineSampling } from '../dist/components/ki-scene-sampling.js';
import profileSampling from './fixtures/references/sampling/card/profile.json';
import inputSampling from './fixtures/references/sampling/card/spec.json';

interface VideoCase {
  readonly define: () => void;
  readonly input: {
    readonly type: string;
    readonly data: unknown;
    readonly say: readonly string[];
  };
  readonly profile: {
    readonly times: readonly number[];
    readonly productionTimes?: readonly number[];
  };
}

export const videoScenes: readonly VideoCase[] = [
  { define: defineTitleCard, profile: profileTitleCard, input: inputTitleCard },
  { define: defineLowerThird, profile: profileLowerThird, input: inputLowerThird },
  { define: defineUiWalkthrough, profile: profileUiWalkthrough, input: inputUiWalkthrough },
  { define: defineAgents, profile: profileAgents, input: inputAgents },
  { define: defineSampling, profile: profileSampling, input: inputSampling },
];
