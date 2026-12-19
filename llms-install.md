# Install BrasilPulse x402 MCP

## Option 1: Remote Streamable HTTP (Zero Install)
URL: `https://brasil.psyverse.fun/mcp`

## Option 2: Local stdio MCP via npx
```json
{
  "mcpServers": {
    "brasilpulse-x402": {
      "command": "npx",
      "args": ["-y", "github:gewenbo01-debug/brasilpulse-x402", "--stdio"]
    }
  }
}
```
