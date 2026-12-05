import type { AppBridge } from '@modelcontextprotocol/ext-apps/app-bridge';
import type { SurfaceActionAcknowledgment, SurfaceToolResult } from '../src/index.js';

/** The reference SDK uses a mutable array for the wire result's text blocks. */
export function sdkToolResult(
  result: SurfaceToolResult | SurfaceActionAcknowledgment,
): Parameters<AppBridge['sendToolResult']>[0] {
  return { ...result, content: [...result.content] };
}
