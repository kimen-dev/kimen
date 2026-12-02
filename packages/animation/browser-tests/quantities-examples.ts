import { defineCustomElement as defineAggregate } from '../dist/components/ki-scene-aggregate.js';
import { defineCustomElement as defineBigNumber } from '../dist/components/ki-scene-big-number.js';
import { defineCustomElement as defineDistribution } from '../dist/components/ki-scene-distribution.js';
import { defineCustomElement as defineRelationship } from '../dist/components/ki-scene-relationship.js';
import { defineCustomElement as defineScaleLadder } from '../dist/components/ki-scene-scale-ladder.js';
import { defineCustomElement as defineUnitChart } from '../dist/components/ki-scene-unit-chart.js';
import aggregate from '../tests/fixtures/quantities/aggregate.json';
import bigNumber from '../tests/fixtures/quantities/big-number.json';
import distribution from '../tests/fixtures/quantities/distribution.json';
import relationship from '../tests/fixtures/quantities/relationship.json';
import scaleLadder from '../tests/fixtures/quantities/scale-ladder.json';
import unitChart from '../tests/fixtures/quantities/unit-chart.json';
import aggregateProfile from './fixtures/references/aggregate/card/profile.json';
import bigNumberProfile from './fixtures/references/big-number/card/profile.json';
import distributionProfile from './fixtures/references/distribution/card/profile.json';
import relationshipProfile from './fixtures/references/relationship/card/profile.json';
import scaleLadderProfile from './fixtures/references/scale-ladder/card/profile.json';
import unitChartProfile from './fixtures/references/unit-chart/card/profile.json';

export const examples = [
  { id: 'aggregate', define: defineAggregate, input: aggregate, profile: aggregateProfile },
  { id: 'big-number', define: defineBigNumber, input: bigNumber, profile: bigNumberProfile },
  {
    id: 'distribution',
    define: defineDistribution,
    input: distribution,
    profile: distributionProfile,
  },
  {
    id: 'relationship',
    define: defineRelationship,
    input: relationship,
    profile: relationshipProfile,
  },
  {
    id: 'scale-ladder',
    define: defineScaleLadder,
    input: scaleLadder,
    profile: scaleLadderProfile,
  },
  { id: 'unit-chart', define: defineUnitChart, input: unitChart, profile: unitChartProfile },
] as const;
