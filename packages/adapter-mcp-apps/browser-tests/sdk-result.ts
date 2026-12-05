import type { AppBridge } from '@modelcontextprotocol/ext-apps/app-bridge';

import {
  surfaceToolResult,
  type SurfaceActionAcknowledgment,
  type SurfaceToolResult,
} from '../src/index.js';

type SdkToolResult = Parameters<AppBridge['sendToolResult']>[0];

/** The SDK accepts mutable result content. Copy it at the test host boundary. */
export function sdkResult(result: SurfaceToolResult | SurfaceActionAcknowledgment): SdkToolResult {
  return { ...result, content: [...result.content] };
}

export function sdkToolResult(...args: Parameters<typeof surfaceToolResult>): SdkToolResult {
  return sdkResult(surfaceToolResult(...args));
}
