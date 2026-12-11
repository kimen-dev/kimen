/**
 * The English singular wording of the card count, by state. The three
 * `singular*Label` props default to undefined, so this text lives only here
 * and in the English base the packs translate (spec 322); the locale key of a
 * state is `singularCountLabel`, `singularLimitLabel` or `singularOverLimitLabel`.
 */
export const singularLabels = {
  count: '{count} card',
  limit: '{count} card, limit {limit}',
  overLimit: '{count} card, limit {limit}, over limit',
} as const;

/** The locale key of the singular wording of a state. */
export function singularKey(state: keyof typeof singularLabels): string {
  return `singular${state.charAt(0).toUpperCase()}${state.slice(1)}Label`;
}
