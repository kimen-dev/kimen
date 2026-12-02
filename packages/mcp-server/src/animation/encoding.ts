export type WebmCodec = 'vp8' | 'vp9';

export class WebmEncoderError extends Error {}

export async function withVp8Fallback<Result>(
  attempt: (codec: WebmCodec) => Promise<Result>,
  signal: AbortSignal,
): Promise<Result> {
  try {
    return await attempt('vp9');
  } catch (error) {
    signal.throwIfAborted();
    if (!(error instanceof WebmEncoderError)) throw error;
    try {
      return await attempt('vp8');
    } catch (fallback) {
      signal.throwIfAborted();
      if (!(fallback instanceof WebmEncoderError)) throw fallback;
      throw new Error(
        `The browser could not export WebM. VP9: ${error.message} VP8: ${fallback.message} Use Chromium or Chrome with a usable WebM encoder.`,
        { cause: fallback },
      );
    }
  }
}
