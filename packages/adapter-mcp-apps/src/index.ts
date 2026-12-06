/**
 * @kimen/adapter-mcp-apps (spec 030, constitution Art. VIII): the MCP Apps
 * (SEP-1865) protocol adapter. It exposes Kimen surfaces to MCP Apps hosts as
 * predeclared, self-contained `ui://` resources whose only render path is the
 * guarded renderer over the neutral catalog (@kimen/catalog), reached through
 * its live surface so a result can change only what it names — the durable
 * catalog and `ki-*` elements never learn the MCP Apps vocabulary. Disposable
 * by design: the exact supported protocol revision lives in `COMPAT.md` and
 * `MCP_APPS_PROTOCOL_VERSIONS`, and a breaking protocol release is absorbed
 * here or retires this package, never touching core.
 */
export {
  acknowledgeSurfaceAction,
  createKimenSurfaceResource,
  declareActionTool,
  declareToolSurface,
  surfaceToolResult,
} from './resource.js';
export type {
  AcknowledgeSurfaceActionOptions,
  KimenActionTool,
  KimenSurfaceResource,
  SurfaceActionAcknowledgment,
  SurfaceContentPolicy,
  SurfaceToolResult,
} from './resource.js';
export { RELAY_MAX_BYTES, SURFACE_ACTION_RELAY_PREFIX } from './relay.js';
export {
  createSurfaceBridge,
  KIMEN_APP_INFO,
  negotiateProtocolVersion,
} from './bridge.js';
export type {
  BridgeRefusal,
  DispatchResult,
  ReceiveResult,
  SurfaceBridge,
  SurfaceBridgeOptions,
  SurfaceColorScheme,
  SurfaceState,
} from './bridge.js';
export {
  isSupportedProtocolVersion,
  JSONRPC_METHOD_NOT_FOUND,
  JSONRPC_VERSION,
  KIMEN_ACTION_KEY,
  KIMEN_ACTION_TOOL,
  KIMEN_SURFACE_KEY,
  MCP_APPS_PROTOCOL_VERSIONS,
  METHOD_HOST_CONTEXT_CHANGED,
  METHOD_INITIALIZE,
  METHOD_INITIALIZED,
  METHOD_MESSAGE,
  METHOD_PING,
  METHOD_RESOURCE_TEARDOWN,
  METHOD_SIZE_CHANGED,
  METHOD_TOOL_CANCELLED,
  METHOD_TOOL_INPUT,
  METHOD_TOOL_INPUT_PARTIAL,
  METHOD_TOOL_RESULT,
  METHOD_TOOLS_CALL,
  parseJsonRpcMessage,
  SURFACE_MIME_TYPE,
  surfaceResourceUri,
  UI_SCHEME,
} from './protocol.js';
export type {
  ActionCallRequest,
  Implementation,
  InitializedNotification,
  InitializeRequest,
  JsonRpcMessage,
  MessageRequest,
  RequestId,
  SizeChangedNotification,
  SurfaceOutboundMessage,
  SurfacePayload,
  SurfaceUpdate,
  ViewResponse,
} from './protocol.js';
export { SURFACE_DOCUMENT } from './generated/surface-document.js';
export { defineKimenSurface } from './surface.js';
export type {
  KimenSurface,
  KimenSurfaceOptions,
  KimenSurfacePolicy,
  SurfaceProfile,
} from './surface.js';
export type { KimenSurfaceArtifact } from './artifact-manifest.js';
