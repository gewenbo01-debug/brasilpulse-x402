/**
 * Discovery descriptors for BrasilPulse x402:
 * /.well-known/x402.json, /.well-known/mcp.json, /openapi.json, /llms.txt
 */

import {
  BASE_USDC_ADDRESS,
  CANONICAL_URL,
  DEFAULT_CEP,
  DEFAULT_CNPJ,
  DEFAULT_NCM,
  GITHUB_REPO_URL,
  HUB_URL,
  PAYMENT_PORTAL,
  PAY_TO_ADDRESS,
  PRICING,
  SAMPLE_CNPJS,
  SERVICE_ID,
  SERVICE_NAME,
  SERVICE_VERSION,
} from "./config.js";
import { getSampleCep, getSampleCnpj, getSampleMacro } from "./brasilEngine.js";

function buildAccept(amountAtomic, description, resourceUrl) {
  return [
    {
      scheme: "exact",
      network: "eip155:8453",
      amount: String(amountAtomic),
      asset: BASE_USDC_ADDRESS,
      payTo: PAY_TO_ADDRESS,
      maxTimeoutSeconds: 120,
      extra: {
        name: "USD Coin",
        version: "2",
        resource: resourceUrl,
        description,
      },
    },
  ];
}

export function buildX402Catalog(baseUrl = CANONICAL_URL) {
  const endpoints = [
    {
      method: "GET",
      url: `${baseUrl}/api/brasil/cnpj`,
      pricing: "$0.002 USDC (Base)",
      description:
        "Zero-key Brazil CNPJ corporate due diligence (BrasilAPI + ReceitaWS failover), QSA partners, CNAE & counterparty risk score ($0.002 Base USDC)",
      accepts: buildAccept(
        PRICING.cnpjAtomic,
        "Brazil CNPJ corporate due diligence, QSA partners & KYB risk score ($0.002 Base USDC)",
        `${baseUrl}/api/brasil/cnpj`
      ),
    },
    {
      method: "GET",
      url: `${baseUrl}/api/brasil/cep`,
      pricing: "$0.001 USDC (Base)",
      description:
        "Brazil CEP postal address validation, IBGE city codes, coordinates & optional Mercosul NCM customs tariff lookup ($0.001 Base USDC)",
      accepts: buildAccept(
        PRICING.cepAtomic,
        "Brazil CEP postal, IBGE municipality & NCM customs lookup ($0.001 Base USDC)",
        `${baseUrl}/api/brasil/cep`
      ),
    },
    {
      method: "GET",
      url: `${baseUrl}/api/brasil/macro`,
      pricing: "$0.002 USDC (Base)",
      description:
        "Live Brazil Central Bank Selic/CDI/IPCA rates, 252-day daily compound yield & 200+ COMPE/ISPB Pix bank directory ($0.002 Base USDC)",
      accepts: buildAccept(
        PRICING.macroAtomic,
        "Live Brazil Selic/CDI/IPCA benchmarks & ISPB Pix bank directory ($0.002 Base USDC)",
        `${baseUrl}/api/brasil/macro`
      ),
    },
  ];

  return {
    version: "x402/2",
    x402Version: 2,
    service: `${SERVICE_NAME} — Brazil CNPJ KYB, CEP/IBGE/NCM & Selic/CDI/ISPB Directory`,
    payTo: PAY_TO_ADDRESS,
    network: "eip155:8453",
    sampleUrl: `${baseUrl}/api/sample/cnpj`,
    resources: [
      `${baseUrl}/api/brasil/cnpj`,
      `${baseUrl}/api/brasil/cep`,
      `${baseUrl}/api/brasil/macro`,
    ],
    accepts: endpoints[0].accepts,
    endpoints,
    discovery: {
      mcp: `${baseUrl}/mcp`,
      mcpManifest: `${baseUrl}/.well-known/mcp.json`,
      openapi: `${baseUrl}/openapi.json`,
      llms: `${baseUrl}/llms.txt`,
    },
    hub: HUB_URL,
  };
}

export function buildMcpManifest(baseUrl = CANONICAL_URL) {
  return {
    name: SERVICE_ID,
    displayName: SERVICE_NAME,
    version: SERVICE_VERSION,
    description:
      "Zero-API-key Brazil CNPJ corporate due diligence, CEP/IBGE + Mercosul NCM tariff lookup & Selic/CDI/ISPB Pix bank directory.",
    url: baseUrl,
    remotes: [{ type: "streamable-http", url: `${baseUrl}/mcp` }],
    x402: {
      network: "eip155:8453",
      asset: BASE_USDC_ADDRESS,
      payTo: PAY_TO_ADDRESS,
      endpoints: [
        { path: "/api/brasil/cnpj", method: "GET", priceUsd: "0.002", amountAtomic: PRICING.cnpjAtomic },
        { path: "/api/brasil/cep", method: "GET", priceUsd: "0.001", amountAtomic: PRICING.cepAtomic },
        { path: "/api/brasil/macro", method: "GET", priceUsd: "0.002", amountAtomic: PRICING.macroAtomic },
      ],
    },
    repository: GITHUB_REPO_URL,
  };
}

export function buildOpenApiSpec(baseUrl = CANONICAL_URL) {
  const sampleCnpj = getSampleCnpj();
  const sampleCep = getSampleCep();
  const sampleMacro = getSampleMacro();
  return {
    openapi: "3.1.0",
    info: {
      title: SERVICE_NAME,
      version: SERVICE_VERSION,
      description:
        "Zero-API-key Brazil CNPJ KYB due diligence (BrasilAPI + ReceitaWS failover), CEP/IBGE + Mercosul NCM lookup & BCB Selic/CDI/IPCA + ISPB Pix bank directory.",
      contact: {
        name: "Psyverse",
        url: PAYMENT_PORTAL,
      },
      "x-guidance":
        `1. Test FREE /api/health, /api/sample/cnpj, /api/sample/cep, /api/sample/macro, or /mcp first. 2. Paid x402 routes require EIP-3009 USDC on Base (eip155:8453) to ${PAY_TO_ADDRESS} via PAYMENT-SIGNATURE ($0.001-$0.002). 3. Unlock the $19 BrasilPulse KYB & Settlement Kit ZIP via POST /api/verify-tx.`,
    },
    servers: [{ url: baseUrl }],
    paths: {
      "/api/health": {
        get: {
          operationId: "getHealth",
          summary: "Service health and endpoint pricing",
          security: [],
          responses: { "200": { description: "Healthy service status JSON" } },
        },
      },
      "/api/sample/cnpj": {
        get: {
          operationId: "sampleCnpj",
          summary: "Calibrated offline CNPJ KYB sample",
          security: [],
          responses: {
            "200": {
              description: "Sample CNPJ due diligence payload",
              content: { "application/json": { example: sampleCnpj } },
            },
          },
        },
      },
      "/api/sample/cep": {
        get: {
          operationId: "sampleCep",
          summary: "Calibrated offline CEP/IBGE & NCM sample",
          security: [],
          responses: {
            "200": {
              description: "Sample CEP + NCM payload",
              content: { "application/json": { example: sampleCep } },
            },
          },
        },
      },
      "/api/sample/macro": {
        get: {
          operationId: "sampleMacro",
          summary: "Calibrated offline Selic/CDI/IPCA & ISPB banks sample",
          security: [],
          responses: {
            "200": {
              description: "Sample macro & Pix bank directory payload",
              content: { "application/json": { example: sampleMacro } },
            },
          },
        },
      },
      "/api/brasil/cnpj": {
        get: {
          operationId: "getBrasilCnpjX402",
          summary: "Brazil CNPJ corporate due diligence & KYB risk score ($0.002 Base USDC)",
          "x-payment-info": {
            protocols: [{ x402: { network: "eip155:8453", asset: "USDC" } }],
            price: { mode: "fixed", amount: "0.002", currency: "USD" },
          },
          parameters: [
            {
              name: "cnpj",
              in: "query",
              required: false,
              description: "14-digit Brazilian CNPJ (with or without punctuation)",
              schema: { type: "string", default: DEFAULT_CNPJ },
            },
          ],
          responses: {
            "200": {
              description: "Verified CNPJ KYB profile with risk score & SHA-256 auditReceipt",
              content: { "application/json": { example: sampleCnpj } },
            },
            "402": { description: "x402 Payment Required ($0.002 Base USDC)" },
          },
        },
      },
      "/api/brasil/cep": {
        get: {
          operationId: "getBrasilCepX402",
          summary: "Brazil CEP postal, IBGE city code & Mercosul NCM tariff lookup ($0.001 Base USDC)",
          "x-payment-info": {
            protocols: [{ x402: { network: "eip155:8453", asset: "USDC" } }],
            price: { mode: "fixed", amount: "0.001", currency: "USD" },
          },
          parameters: [
            { name: "cep", in: "query", required: false, schema: { type: "string", default: DEFAULT_CEP } },
            { name: "ncm", in: "query", required: false, schema: { type: "string", default: DEFAULT_NCM } },
          ],
          responses: {
            "200": {
              description: "Normalized CEP address, IBGE code, coordinates & NCM details",
              content: { "application/json": { example: sampleCep } },
            },
            "402": { description: "x402 Payment Required ($0.001 Base USDC)" },
          },
        },
      },
      "/api/brasil/macro": {
        get: {
          operationId: "getBrasilMacroX402",
          summary: "Live Brazil Selic/CDI/IPCA rates & COMPE/ISPB bank directory ($0.002 Base USDC)",
          "x-payment-info": {
            protocols: [{ x402: { network: "eip155:8453", asset: "USDC" } }],
            price: { mode: "fixed", amount: "0.002", currency: "USD" },
          },
          parameters: [
            { name: "bankQuery", in: "query", required: false, schema: { type: "string", default: "" } },
            { name: "limit", in: "query", required: false, schema: { type: "integer", default: 10 } },
          ],
          responses: {
            "200": {
              description: "Selic/CDI/IPCA benchmarks, daily 252d factors & matching ISPB banks",
              content: { "application/json": { example: sampleMacro } },
            },
            "402": { description: "x402 Payment Required ($0.002 Base USDC)" },
          },
        },
      },
    },
  };
}

export function buildLlmsTxt(baseUrl = CANONICAL_URL) {
  return `# ${SERVICE_NAME}
> Zero-API-key Brazil CNPJ corporate due diligence, CEP/IBGE + Mercosul NCM tariff lookup & Selic/CDI/ISPB Pix bank directory via Base USDC x402 & MCP.

- Canonical URL: ${baseUrl}
- Streamable HTTP MCP: ${baseUrl}/mcp
- Local stdio MCP CLI: npx -y github:gewenbo01-debug/brasilpulse-x402 --stdio
- OpenAPI 3.1: ${baseUrl}/openapi.json
- x402 Catalog: ${baseUrl}/.well-known/x402.json
- MCP Manifest: ${baseUrl}/.well-known/mcp.json
- Pay-to Wallet (Base USDC): ${PAY_TO_ADDRESS} (gewenbo.eth)
- Human Payment Portal: ${PAYMENT_PORTAL}
- Sovereign AI All-Kit Bundle ($59): ${HUB_URL}

## Paid x402 Endpoints (Base eip155:8453 USDC)
- GET/POST ${baseUrl}/api/brasil/cnpj ($0.002): Modulo-11 validation + BrasilAPI/ReceitaWS failover + QSA/CNAE + 0-100 KYB risk score.
- GET/POST ${baseUrl}/api/brasil/cep ($0.001): CEP v2 + ViaCEP failover + 7-digit IBGE city code + optional 8-digit Mercosul NCM lookup.
- GET/POST ${baseUrl}/api/brasil/macro ($0.002): Live Selic, CDI, IPCA benchmarks + 252-day compounding + 200+ COMPE/ISPB bank search.

## Free Samples & $19 Self-Hosted Kit
- GET ${baseUrl}/api/sample/cnpj
- GET ${baseUrl}/api/sample/cep
- GET ${baseUrl}/api/sample/macro
- GET ${baseUrl}/api/sample-kit (2-file preview ZIP)
- Curated sample CNPJs: ${SAMPLE_CNPJS.map((c) => c.cnpj).join(", ")}
`;
}
