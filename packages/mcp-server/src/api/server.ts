import type { Catalog, RenderResult } from '@kimen/catalog';
import type { McpServer } from '@modelcontextprotocol/server';

/** An effective native catalog and its guarded, synchronous preflight. */
export interface NativeDiscoverySurface {
  readonly catalog: Catalog;
  readonly icons: readonly string[];
  readonly validate: (spec: unknown) => RenderResult;
}

/** Trusted configuration of one server's agent offer. */
export interface KimenServerOptions {
  /** The registered catalog the host offers, including any consumer-owned entries. */
  readonly catalog: Catalog;
  /** An X4 artifact, or a native offer derived from the host's registry. */
  readonly surface?: { readonly document: string } | NativeDiscoverySurface;
}

/** Creates a Kimen MCP server for one connection with its own catalog and surface. */
export declare function createKimenServer(options?: KimenServerOptions): McpServer;
