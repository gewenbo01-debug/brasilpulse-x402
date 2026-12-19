/**
 * x402 Payment Required (v2 + v1) verification and settlement via PayAI Facilitator on Base Mainnet.
 */

import {
  BASE_USDC_ADDRESS,
  DEFAULT_CNPJ,
  FACILITATOR_URL,
  PAYMENT_PORTAL,
  PAY_TO_ADDRESS,
} from "./config.js";
import { getSampleCnpj } from "./brasilEngine.js";

export function buildPaymentRequirements({ amountAtomic, resourceUrl, description }) {
  return {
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
  };
}

export function buildPaymentRequiredBody({
  amountAtomic,
  resourceUrl,
  description,
  bazaarMeta = null,
}) {
  const requirements = buildPaymentRequirements({ amountAtomic, resourceUrl, description });
  const priceUsd = (Number(amountAtomic) / 1e6).toFixed(4).replace(/0+$/, "").replace(/\.$/, "");
  const method = bazaarMeta?.method || "GET";
  const queryParams = bazaarMeta?.queryParams || { cnpj: DEFAULT_CNPJ };
  const bodyParams = bazaarMeta?.bodyParams || { cnpj: DEFAULT_CNPJ };
  const requiredParams = bazaarMeta?.requiredParams || [];
  const outputExample = bazaarMeta?.outputExample || getSampleCnpj();

  const inputSchemaProps =
    method === "GET"
      ? {
          queryParams: {
            type: "object",
            properties: Object.fromEntries(Object.keys(queryParams).map((k) => [k, { type: "string" }])),
            required: requiredParams,
          },
        }
      : {
          body: {
            type: "object",
            properties: Object.fromEntries(Object.keys(bodyParams).map((k) => [k, { type: "string" }])),
            required: requiredParams,
          },
        };

  return {
    x402Version: 2,
    error: "Payment Required",
    message: `This endpoint requires $${priceUsd} USDC on Base (eip155:8453) via x402.`,
    resource: {
      url: resourceUrl,
      description,
      mimeType: "application/json",
    },
    accepts: [requirements],
    extensions: {
      bazaar: {
        name: bazaarMeta?.name || "BrasilPulse x402",
        discoverable: true,
        category: "verification",
        tags: ["brazil", "cnpj", "cep", "kyb", "selic", "brasilapi", "x402"],
        info: {
          input: {
            type: "http",
            method,
            ...(method === "GET" ? { queryParams } : { bodyParams }),
            headers: {
              "PAYMENT-SIGNATURE": "x402 EIP-3009 USDC payment signature (Base mainnet)",
            },
          },
          output: {
            type: "json",
            example: outputExample,
          },
        },
        schema: {
          $schema: "https://json-schema.org/draft/2020-12/schema",
          type: "object",
          properties: {
            input: {
              type: "object",
              properties: {
                method: { type: "string", const: method },
                ...inputSchemaProps,
              },
              required: ["method", method === "GET" ? "queryParams" : "body"],
            },
            output: {
              type: "object",
              properties: {
                type: { type: "string", const: "json" },
                example: { type: "object" },
              },
              required: ["type"],
            },
          },
          required: ["input", "output"],
        },
      },
    },
    human_fallback: {
      payment_portal: PAYMENT_PORTAL,
      ens: "gewenbo.eth",
      wallet: PAY_TO_ADDRESS,
      note: "For the $19 BrasilPulse KYB Kit ZIP or manual billing, visit psyverse.fun/payment.",
    },
  };
}

export function encodeBase64Json(obj) {
  return Buffer.from(JSON.stringify(obj), "utf8").toString("base64");
}

export function buildCompactPaymentHeader({ amountAtomic, resourceUrl, description }) {
  return encodeBase64Json({
    x402Version: 2,
    accepts: [buildPaymentRequirements({ amountAtomic, resourceUrl, description })],
  });
}

export function extractPaymentHeader(headers = {}) {
  const raw =
    headers["payment-signature"] ||
    headers["x-payment"] ||
    headers["PAYMENT-SIGNATURE"] ||
    headers["X-PAYMENT"];
  if (!raw) return null;
  const trimmed = String(raw).trim();
  if (!trimmed) return null;
  try {
    return JSON.parse(Buffer.from(trimmed, "base64").toString("utf8"));
  } catch {
    try {
      return JSON.parse(trimmed);
    } catch {
      return null;
    }
  }
}

export async function verifyAndSettleX402({
  paymentPayload,
  amountAtomic,
  resourceUrl,
  description,
}) {
  const reqV2 = buildPaymentRequirements({ amountAtomic, resourceUrl, description });
  const normalizedPayload =
    paymentPayload && !paymentPayload.accepted ? { ...paymentPayload, accepted: reqV2 } : paymentPayload;
  const body = {
    x402Version: normalizedPayload?.x402Version || 2,
    paymentPayload: normalizedPayload,
    paymentRequirements: reqV2,
  };

  const verifyRes = await fetch(`${FACILITATOR_URL}/verify`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10000),
  });
  const verifyJson = await verifyRes.json().catch(() => ({}));
  if (!verifyRes.ok || !verifyJson.isValid) {
    return {
      ok: false,
      stage: "verify",
      reason: verifyJson.invalidReason || verifyJson.error || `HTTP ${verifyRes.status}`,
    };
  }

  const settleRes = await fetch(`${FACILITATOR_URL}/settle`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
  });
  const settleJson = await settleRes.json().catch(() => ({}));
  if (!settleRes.ok || !settleJson.success) {
    return {
      ok: false,
      stage: "settle",
      reason: settleJson.errorReason || settleJson.error || `HTTP ${settleRes.status}`,
    };
  }

  return {
    ok: true,
    payer: verifyJson.payer || settleJson.payer || null,
    settlement: {
      transaction: settleJson.transaction || null,
      network: settleJson.network || "eip155:8453",
      payer: settleJson.payer || verifyJson.payer || null,
    },
  };
}
