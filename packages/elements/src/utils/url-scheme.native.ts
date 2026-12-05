import { parseHttpSource, readHttpSource } from '../components/ki-sources/sources-hostname.js';
import { absoluteHttpInput, escapeHttpDestinationInput } from './url-scheme.js';
export {
  artifactPreviewUrl,
  escapeNavigationTail,
  MARKDOWN_ORIGINS_ATTRIBUTE,
  offendingScheme,
  RICH_TEXT_ORIGINS_ATTRIBUTE,
} from './url-scheme.js';

/** Read an origin without relying on React Native to separate the authority. */
export function absoluteHttpOrigin(value: string): string | null {
  const input = absoluteHttpInput(value);
  return input ? (readHttpSource(input)?.origin ?? null) : null;
}

/** Serialize a link using the same canonical authority as the native origin policy. */
export function absoluteHttpDestination(value: string): string | undefined {
  const input = absoluteHttpInput(escapeHttpDestinationInput(value));
  return input ? parseHttpSource(input)?.destination : undefined;
}
