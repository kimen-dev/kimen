import { buildPackedConsumerExample } from '../scripts/check-consumer-example.mjs';

export default async function setup({ provide }) {
  provide('consumerDocument', await buildPackedConsumerExample());
}
