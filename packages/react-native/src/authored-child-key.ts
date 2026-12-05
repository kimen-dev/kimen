// Repeated React.Children normalization can escape a synthesized path again.
const POSITIONAL_PATH = /^(?:[./:$]+[0-9a-z]+)+$/u;

export function authoredChildKey(key: string | null): string | undefined {
  if (key === null) return undefined;
  const path = key.replaceAll(/\$\./gu, '.');
  return path.startsWith('.') && POSITIONAL_PATH.test(path) && !path.includes('$')
    ? undefined
    : key;
}
