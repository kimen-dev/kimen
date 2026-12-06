# @kimen/mcp-server

> Kimen MCP server for catalog queries, guarded MCP Apps and Kimen Animation export. Browser-backed tools use the optional playwright-core peer and a locally installed browser.

## When to use

Connect an MCP agent to the vocabulary your project offers. Supply your registered catalog for discovery and guarded validation, and pair it with the matching offline artifact to enable interactive MCP Apps rendering.

## When not to use

Use the stock kimen-mcp executable for the standard Kimen catalog and View.

## Entry points

- `createKimenServer({ catalog, surface? }?) => McpServer`: Creates one server per connection. Listing, descriptions, guidance, schema and validation use the supplied catalog. Supply an X4 artifact for an interactive MCP Apps View or an effective native offer for renderer-aware discovery. The server enforces its URL, action and budget rules.
