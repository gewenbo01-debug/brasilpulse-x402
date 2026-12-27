# BrasilPulse x402

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-gewenbo01-debug-brasilpulse-x402-da5a837f/badge.svg)](https://www.tensorblock.co/mcp/servers/github-gewenbo01-debug-brasilpulse-x402-da5a837f)

Zero-API-key Brazil CNPJ corporate due diligence (`BrasilAPI` + `ReceitaWS` failover), CEP/IBGE + Mercosul NCM customs tariff lookup (`BrasilAPI` + `ViaCEP` failover), and live Banco Central `Selic`/`CDI`/`IPCA` benchmarks + 200+ COMPE/ISPB Pix bank directory via **Base USDC x402** & **Streamable HTTP / stdio MCP**.

- **Live:** https://brasil.psyverse.fun
- **MCP Endpoint:** https://brasil.psyverse.fun/mcp
- **OpenAPI 3.1:** https://brasil.psyverse.fun/openapi.json
- **Sovereign AI All-Kit Bundle ($59):** https://sovereign-ai.psyverse.fun
- **Sovereign Payment Portal:** https://psyverse.fun/payment

## Paid x402 Endpoints (Base `eip155:8453` USDC)

| Route | Price | Purpose |
| :--- | :--- | :--- |
| `GET/POST /api/brasil/cnpj` | `$0.002` | Modulo-11 validation, BrasilAPI/ReceitaWS failover, QSA partners, CNAE & 0–100 KYB risk score |
| `GET/POST /api/brasil/cep` | `$0.001` | CEP v2 + ViaCEP failover, 7-digit IBGE city code, coordinates & optional NCM tariff lookup |
| `GET/POST /api/brasil/macro` | `$0.002` | Live Selic/CDI/IPCA rates, 252-day daily factor, Fisher real yield & COMPE/ISPB bank search |

## Quickstart

```bash
npx -y github:gewenbo01-debug/brasilpulse-x402 --sample
npx -y github:gewenbo01-debug/brasilpulse-x402 --cnpj 00000000000191
npx -y github:gewenbo01-debug/brasilpulse-x402 --stdio
```

## Verification

```bash
npm test
```
