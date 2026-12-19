/**
 * Streamable HTTP & stdio MCP Server for BrasilPulse x402.
 */

import {
  CANONICAL_URL,
  PRICING,
  SERVICE_ID,
  SERVICE_NAME,
  SERVICE_VERSION,
} from "./config.js";
import {
  getSampleCep,
  getSampleCnpj,
  getSampleMacro,
  runCepNcmLookup,
  runCnpjLookup,
  runMacroBankLookup,
  validateCepParams,
  validateCnpjParams,
  validateMacroParams,
} from "./brasilEngine.js";
import { buildPaymentRequiredBody, extractPaymentHeader, verifyAndSettleX402 } from "./x402.js";

const TOOL_LIST = [
  {
    name: "lookup_brasil_cnpj",
    description:
      "Run Modulo-11 check-digit validation and live Brazil CNPJ corporate due diligence via BrasilAPI + ReceitaWS failover, returning status, CNAE, QSA partners & 0-100 KYB risk verdict (or pass sample=true).",
    annotations: {
      title: "Brazil CNPJ Corporate Due Diligence",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        cnpj: { type: "string", minLength: 14, maxLength: 18, description: "14-digit Brazilian CNPJ (default 00000000000191)" },
        sample: { type: "boolean", description: "Return calibrated offline sample without network calls" },
      },
    },
  },
  {
    name: "lookup_brasil_cep_ncm",
    description:
      "Validate Brazilian 8-digit CEP postal code via BrasilAPI + ViaCEP failover, returning IBGE municipality code, timezone, coordinates & optional Mercosul NCM customs tariff details (or pass sample=true).",
    annotations: {
      title: "Brazil CEP, IBGE & NCM Lookup",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        cep: { type: "string", minLength: 8, maxLength: 10, description: "8-digit Brazilian CEP (default 01001000)" },
        ncm: { type: "string", minLength: 4, maxLength: 10, description: "Optional 4-to-8-digit Mercosul NCM tariff code" },
        sample: { type: "boolean", description: "Return calibrated offline sample without network calls" },
      },
    },
  },
  {
    name: "get_brasil_macro_banks",
    description:
      "Fetch live Brazilian Central Bank Selic, CDI & IPCA benchmarks with 252-day daily compound factors plus filtered COMPE/ISPB bank directory for Pix/TED settlement (or pass sample=true).",
    annotations: {
      title: "Brazil Selic/CDI & ISPB Bank Directory",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        bankQuery: { type: "string", maxLength: 60, description: "Optional bank name, COMPE code (e.g. 260) or ISPB filter" },
        limit: { type: "integer", minimum: 1, maximum: 50, description: "Max banks to return 1..50 (default 10)" },
        sample: { type: "boolean", description: "Return calibrated offline sample without network calls" },
      },
    },
  },
  {
    name: "lookup_brasil_cnpj_paid",
    description:
      "Paid x402 endpoint ($0.002 Base USDC): live Brazil CNPJ corporate due diligence, QSA partners, 0-100 KYB risk score & SHA-256 auditReceipt.",
    annotations: {
      title: "Paid Brazil CNPJ KYB (x402)",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        cnpj: { type: "string", minLength: 14, maxLength: 18 },
      },
    },
  },
  {
    name: "lookup_brasil_cep_ncm_paid",
    description:
      "Paid x402 endpoint ($0.001 Base USDC): Brazil CEP postal validation, IBGE city code, NCM tariff metadata & SHA-256 auditReceipt.",
    annotations: {
      title: "Paid Brazil CEP & NCM (x402)",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        cep: { type: "string", minLength: 8, maxLength: 10 },
        ncm: { type: "string", minLength: 4, maxLength: 10 },
      },
    },
  },
  {
    name: "get_brasil_macro_banks_paid",
    description:
      "Paid x402 endpoint ($0.002 Base USDC): live Selic, CDI, IPCA benchmarks, ISPB bank directory & SHA-256 auditReceipt.",
    annotations: {
      title: "Paid Brazil Macro & Pix Banks (x402)",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        bankQuery: { type: "string", maxLength: 60 },
        limit: { type: "integer", minimum: 1, maximum: 50 },
      },
    },
  },
];

export { TOOL_LIST as MCP_TOOLS };

function jsonRpcResult(id, result) {
  return { jsonrpc: "2.0", id: id ?? null, result };
}

function jsonRpcError(id, code, message) {
  return { jsonrpc: "2.0", id: id ?? null, error: { code, message } };
}

async function runPaidMcpTool({ args, headers, baseUrl, amountAtomic, pathSuffix, description, validateFn, runner }) {
  const err = validateFn(args);
  if (err) {
    return {
      isError: true,
      content: [{ type: "text", text: JSON.stringify({ error: err }) }],
    };
  }
  const resourceUrl = `${baseUrl}${pathSuffix}`;
  const paymentPayload = extractPaymentHeader(headers) || (args._x402 ? args._x402 : null);
  if (!paymentPayload) {
    const body = buildPaymentRequiredBody({ amountAtomic, resourceUrl, description });
    return {
      isError: true,
      content: [{ type: "text", text: JSON.stringify(body, null, 2) }],
      _meta: { "x402/paymentRequired": body },
    };
  }
  const settled = await verifyAndSettleX402({ paymentPayload, amountAtomic, resourceUrl, description });
  if (!settled.ok) {
    return {
      isError: true,
      content: [{ type: "text", text: JSON.stringify({ error: "Payment verification failed", reason: settled.reason }) }],
    };
  }
  const data = await runner();
  return {
    content: [{ type: "text", text: JSON.stringify({ ...data, x402_settlement: settled.settlement }, null, 2) }],
  };
}

export async function handleMcpRequest(rpc, { baseUrl = CANONICAL_URL, headers = {} } = {}) {
  if (!rpc || typeof rpc !== "object") {
    return jsonRpcError(null, -32600, "Invalid JSON-RPC request");
  }
  const { id, method, params } = rpc;
  if (method === "notifications/initialized" || method === "notifications/cancelled") {
    return null;
  }

  if (method === "initialize") {
    return jsonRpcResult(id, {
      protocolVersion: params?.protocolVersion || "2025-03-26",
      capabilities: { tools: { listChanged: false } },
      serverInfo: { name: SERVICE_ID, title: SERVICE_NAME, version: SERVICE_VERSION },
    });
  }

  if (method === "ping") {
    return jsonRpcResult(id, {});
  }

  if (method === "tools/list") {
    return jsonRpcResult(id, { tools: TOOL_LIST });
  }

  if (method === "tools/call") {
    const toolName = params?.name;
    const args = params?.arguments || {};

    try {
      if (toolName === "lookup_brasil_cnpj") {
        const chk = validateCnpjParams(args);
        if (!chk.ok && !args.sample) return jsonRpcResult(id, { isError: true, content: [{ type: "text", text: chk.error }] });
        const data = args.sample ? getSampleCnpj() : await runCnpjLookup(args);
        return jsonRpcResult(id, { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] });
      }
      if (toolName === "lookup_brasil_cep_ncm") {
        const chk = validateCepParams(args);
        if (!chk.ok && !args.sample) return jsonRpcResult(id, { isError: true, content: [{ type: "text", text: chk.error }] });
        const data = args.sample ? getSampleCep() : await runCepNcmLookup(args);
        return jsonRpcResult(id, { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] });
      }
      if (toolName === "get_brasil_macro_banks") {
        const chk = validateMacroParams(args);
        if (!chk.ok && !args.sample) return jsonRpcResult(id, { isError: true, content: [{ type: "text", text: chk.error }] });
        const data = args.sample ? getSampleMacro() : await runMacroBankLookup(args);
        return jsonRpcResult(id, { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] });
      }
      if (toolName === "lookup_brasil_cnpj_paid") {
        const res = await runPaidMcpTool({
          args,
          headers,
          baseUrl,
          amountAtomic: PRICING.cnpjAtomic,
          pathSuffix: "/api/brasil/cnpj",
          description: "Brazil CNPJ corporate due diligence & KYB risk score ($0.002 Base USDC)",
          validateFn: (a) => {
            const c = validateCnpjParams(a);
            return c.ok ? null : c.error;
          },
          runner: () => runCnpjLookup(args),
        });
        return jsonRpcResult(id, res);
      }
      if (toolName === "lookup_brasil_cep_ncm_paid") {
        const res = await runPaidMcpTool({
          args,
          headers,
          baseUrl,
          amountAtomic: PRICING.cepAtomic,
          pathSuffix: "/api/brasil/cep",
          description: "Brazil CEP postal, IBGE city code & NCM tariff lookup ($0.001 Base USDC)",
          validateFn: (a) => {
            const c = validateCepParams(a);
            return c.ok ? null : c.error;
          },
          runner: () => runCepNcmLookup(args),
        });
        return jsonRpcResult(id, res);
      }
      if (toolName === "get_brasil_macro_banks_paid") {
        const res = await runPaidMcpTool({
          args,
          headers,
          baseUrl,
          amountAtomic: PRICING.macroAtomic,
          pathSuffix: "/api/brasil/macro",
          description: "Live Brazil Selic/CDI/IPCA rates & ISPB Pix bank directory ($0.002 Base USDC)",
          validateFn: (a) => {
            const c = validateMacroParams(a);
            return c.ok ? null : c.error;
          },
          runner: () => runMacroBankLookup(args),
        });
        return jsonRpcResult(id, res);
      }
      return jsonRpcError(id, -32601, `Unknown tool: ${toolName}`);
    } catch (err) {
      return jsonRpcResult(id, { isError: true, content: [{ type: "text", text: JSON.stringify({ error: err.message }) }] });
    }
  }

  return jsonRpcError(id, -32601, `Method not found: ${method}`);
}
