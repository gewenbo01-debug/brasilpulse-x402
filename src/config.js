/**
 * Core configuration for BrasilPulse x402 (Brazil CNPJ KYB, CEP/IBGE/NCM & Selic/CDI/ISPB Directory).
 */

export const SERVICE_ID = "brasilpulse-x402";
export const SERVICE_NAME = "BrasilPulse x402";
export const SERVICE_VERSION = "1.0.0";
export const CANONICAL_URL = "https://brasil.psyverse.fun";
export const GITHUB_REPO_URL = "https://github.com/gewenbo01-debug/brasilpulse-x402";
export const GLAMA_CONNECTOR_URL =
  "https://glama.ai/mcp/connectors/io.github.gewenbo01-debug/brasilpulse-x402";
export const GLAMA_BADGE_URL =
  "https://glama.ai/mcp/connectors/io.github.gewenbo01-debug/brasilpulse-x402/badges/score.svg";
export const HUB_URL = "https://sovereign-ai.psyverse.fun";

export const PAY_TO_ADDRESS = "0x240C74A953Fc04Fe8cD713c68b53e94d9b449F8C";
export const BASE_USDC_ADDRESS = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";
export const FACILITATOR_URL = process.env.X402_FACILITATOR_URL || "https://facilitator.payai.network";
export const PAYMENT_PORTAL = "https://psyverse.fun/payment";
export const PAYPAL_URL = "https://paypal.me/gewenbo888/19";

export const LICENSE_SIGNING_SECRET =
  process.env.BRASILPULSE_LICENSE_SECRET || "brasilpulse-x402-kyb-secret-2026";

export const PRICING = {
  cnpjAtomic: "2000", // $0.002 USDC on Base
  cepAtomic: "1000", // $0.001 USDC on Base
  macroAtomic: "2000", // $0.002 USDC on Base
  kitUsd: 19,
  kitAtomic: 19_000_000,
};

export const BRASILAPI_BASE = "https://brasilapi.com.br/api";
export const RECEITAWS_BASE = "https://receitaws.com.br/v1/cnpj";
export const VIACEP_BASE = "https://viacep.com.br/ws";
export const DEFAULT_CNPJ = "00000000000191"; // Banco do Brasil S.A.
export const DEFAULT_CEP = "01001000"; // Praça da Sé, São Paulo - SP
export const DEFAULT_NCM = "84713012"; // Portable ADP machines
export const USER_AGENT = "BrasilPulse/1.0 (https://brasil.psyverse.fun)";

export const SAMPLE_CNPJS = [
  { cnpj: "00000000000191", label: "Banco do Brasil S.A. (00.000.000/0001-91)" },
  { cnpj: "33000167000101", label: "Petrobras S.A. (33.000.167/0001-01)" },
  { cnpj: "18236120000158", label: "Nu Pagamentos S.A. / Nubank (18.236.120/0001-58)" },
  { cnpj: "60701190000104", label: "Itaú Unibanco S.A. (60.701.190/0001-04)" },
  { cnpj: "47960950000121", label: "Magazine Luiza S.A. (47.960.950/0001-21)" },
];

export const EVM_PAYMENT_CHAINS = {
  base: {
    name: "Base Mainnet",
    chainId: 8453,
    rpcUrl: "https://mainnet.base.org",
    rpcUrls: ["https://mainnet.base.org", "https://base-rpc.publicnode.com", "https://1rpc.io/base"],
    tokens: { USDC: { address: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", decimals: 6 } },
    explorer: "https://basescan.org/tx/",
  },
  arbitrum: {
    name: "Arbitrum One",
    chainId: 42161,
    rpcUrl: "https://arb1.arbitrum.io/rpc",
    rpcUrls: ["https://arb1.arbitrum.io/rpc", "https://arbitrum-one-rpc.publicnode.com", "https://1rpc.io/arb"],
    tokens: {
      USDC: { address: "0xaf88d065e77c8cC2239327C5EDb3A432268e5831", decimals: 6 },
      USDT: { address: "0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9", decimals: 6 },
    },
    explorer: "https://arbiscan.io/tx/",
  },
  optimism: {
    name: "Optimism",
    chainId: 10,
    rpcUrl: "https://mainnet.optimism.io",
    rpcUrls: ["https://mainnet.optimism.io", "https://optimism-rpc.publicnode.com", "https://1rpc.io/op"],
    tokens: {
      USDC: { address: "0x0b2C639c533813f4Aa9D7837CAf62653d097Ff85", decimals: 6 },
      USDT: { address: "0x94b008aA00579c1307B0EF2c499aD98a8ce58e58", decimals: 6 },
    },
    explorer: "https://optimistic.etherscan.io/tx/",
  },
  polygon: {
    name: "Polygon PoS",
    chainId: 137,
    rpcUrl: "https://polygon-bor-rpc.publicnode.com",
    rpcUrls: ["https://polygon-bor-rpc.publicnode.com", "https://1rpc.io/matic", "https://polygon-rpc.com"],
    tokens: {
      USDC: { address: "0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359", decimals: 6 },
      USDT: { address: "0xc2132D05D31c914a87C6611C10748AEb04B58e8F", decimals: 6 },
    },
    explorer: "https://polygonscan.com/tx/",
  },
  ethereum: {
    name: "Ethereum Mainnet",
    chainId: 1,
    rpcUrl: "https://ethereum-rpc.publicnode.com",
    rpcUrls: ["https://ethereum-rpc.publicnode.com", "https://1rpc.io/eth", "https://cloudflare-eth.com"],
    tokens: {
      USDC: { address: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48", decimals: 6 },
      USDT: { address: "0xdAC17F958D2ee523a2206206994597C13D831ec7", decimals: 6 },
    },
    explorer: "https://etherscan.io/tx/",
  },
};

export const BRASIL_GUIDES = [
  {
    slug: "zero-key-brazil-cnpj-kyb-verification-api",
    title: "Zero-Key Brazil CNPJ KYB Verification API for AI Agents ($0.002/Call)",
    description:
      "Replace $0.02-$0.20/call Brazil compliance wrappers with live Receita Federal CNPJ due diligence, QSA partners, CNAE codes & counterparty risk score via x402.",
    summary:
      "LatAm onboarding and B2B payment agents get overcharged $0.02-$0.20 per CNPJ check or blocked by rate-limited single sources. BrasilPulse validates Modulo-11 check digits locally, queries BrasilAPI with automatic ReceitaWS failover, scores operational risk 0-100, and signs a SHA-256 auditReceipt for $0.002.",
    faqs: [
      {
        q: "How does BrasilPulse avoid single-source Receita Federal rate limits?",
        a: "BrasilPulse queries BrasilAPI first with a 180-second cache and automatically fails over to ReceitaWS if the primary upstream throttles or times out.",
      },
      {
        q: "Are invalid CNPJ numbers billed via x402?",
        a: "Never. BrasilPulse runs Receita Federal Modulo-11 check-digit validation before x402 payment settlement, rejecting malformed CNPJs with HTTP 400 before charging USDC.",
      },
    ],
  },
  {
    slug: "brazil-cep-ibge-postal-ncm-tariff-api",
    title: "Brazil CEP Postal Validation, IBGE City Codes & Mercosul NCM Tariff API ($0.001)",
    description:
      "Normalize Brazilian addresses, IBGE municipality codes, coordinates, and 8-digit Mercosul NCM customs tariff descriptions in one key-free x402 call.",
    summary:
      "E-commerce checkout, NF-e invoice generation, and cross-border customs agents require exact IBGE municipality IDs and 8-digit Mercosul NCM codes. BrasilPulse cross-checks BrasilAPI CEP v2 against ViaCEP and returns optional NCM tariff metadata for $0.001.",
    faqs: [
      {
        q: "What is the IBGE code used for in Brazil?",
        a: "Every Brazilian NF-e / NFS-e electronic tax invoice and Pix merchant registration requires the 7-digit IBGE municipality code returned in the CEP payload.",
      },
      {
        q: "Can agents look up Mercosul NCM customs codes alongside CEP?",
        a: "Yes. Pass ?cep=01001000&ncm=84713012 to enrich shipping destination validation with official NCM tariff descriptions and GECEX legal acts.",
      },
    ],
  },
  {
    slug: "brazil-selic-cdi-ipca-rates-ispb-pix-directory",
    title: "Live Brazil Selic, CDI, IPCA Rates & ISPB Pix Bank Directory API ($0.002)",
    description:
      "Fetch Brazilian Central Bank Selic, CDI, and IPCA macro benchmarks plus 200+ COMPE/ISPB bank routing records for Pix & TED treasury agents.",
    summary:
      "Treasury and DeFi RWA agents pricing BRL credit or validating Pix/TED counterparties need live Selic/CDI annualized yields, daily compounding factors (252 business days), real yield above IPCA inflation, and exact 8-digit ISPB bank codes.",
    faqs: [
      {
        q: "How is daily CDI yield computed from the annual Selic/CDI benchmark?",
        a: "Brazilian money markets compound over 252 business days per year: dailyFactor = (1 + annualPct / 100) ^ (1 / 252) - 1.",
      },
      {
        q: "What is the difference between COMPE code and ISPB?",
        a: "COMPE is the legacy 3-digit bank code (e.g., 001 for Banco do Brasil, 260 for Nu Pagamentos), while ISPB is the 8-digit identifier required by the Central Bank STR/Pix clearing rails.",
      },
    ],
  },
  {
    slug: "brasilapi-vs-paid-kyb-aggregators-cost-benchmark",
    title: "BrasilAPI + ReceitaWS Failover vs $0.20/Call Brazil Compliance APIs",
    description:
      "Benchmarking cost, latency, and auditability across Brazil corporate verification wrappers and self-hosted x402 infrastructure.",
    summary:
      "Proprietary LatAm KYB wrappers mark up public Receita Federal and Banco Central feeds by 10x-100x ($0.02-$0.20 per call). By combining deterministic CNPJ check-digit math, dual-source failover, and the $19 self-hosted KYB kit, teams drop per-check cost below $0.002.",
    faqs: [
      {
        q: "What is included in the $19 BrasilPulse KYB & Settlement Kit ZIP?",
        a: "Eight zero-dependency Node.js modules: Modulo-11 CNPJ/CPF validators, BrasilAPI+ReceitaWS failover client, ViaCEP+NCM helper, 252-day CDI yield engine, x402 paywall middleware, 5-chain USDC/USDT verifier, and a GitHub Action sentinel.",
      },
      {
        q: "Which blockchains unlock the $19 kit?",
        a: "Base (USDC), Arbitrum (USDC/USDT), Optimism (USDC/USDT), Polygon (USDC/USDT), and Ethereum Mainnet (USDC/USDT), plus PayPal and Alipay/WeChat via psyverse.fun/payment.",
      },
    ],
  },
  {
    slug: "mcp-claude-cursor-brazil-kyb-tooling",
    title: "Zero-Key Brazil CNPJ, CEP & Pix Bank MCP Server for Claude & Cursor",
    description:
      "Connect Claude Desktop, Cursor, or OpenClaw to live Brazilian corporate registries and Central Bank benchmarks via Streamable HTTP or npx stdio MCP.",
    summary:
      "BrasilPulse exposes six read-only annotated MCP tools over Streamable HTTP (https://brasil.psyverse.fun/mcp) and local stdio (npx -y github:gewenbo01-debug/brasilpulse-x402 --stdio) with zero API keys.",
    faqs: [
      {
        q: "Do the MCP tools work without an x402 wallet?",
        a: "Yes. Three read-only tools (lookup_brasil_cnpj, lookup_brasil_cep_ncm, get_brasil_macro_banks) run free or with sample=true, alongside three paid x402 settlement tools.",
      },
      {
        q: "Are all MCP tools annotated with readOnlyHint?",
        a: "Yes, 6/6 tools carry complete MCP safety annotations (readOnlyHint: true, destructiveHint: false) and strict additionalProperties: false JSON schemas.",
      },
    ],
  },
];
