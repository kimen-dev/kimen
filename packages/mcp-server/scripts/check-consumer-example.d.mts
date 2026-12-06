import type { CallToolResult } from '@modelcontextprotocol/client';

export function verifyPackedAgentExample(): Promise<{
  document: string;
  results: CallToolResult[];
}>;
