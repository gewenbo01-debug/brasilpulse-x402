import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import http from "node:http";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import {
  analyzeMacroAndBanks,
  computeCnpjRiskProfile,
  formatCep,
  formatCnpj,
  isValidCnpjDigits,
  validateCepParams,
  validateCnpjParams,
  validateMacroParams,
} from "../src/brasilEngine.js";
import { PAY_TO_ADDRESS } from "../src/config.js";
import { routeRequest } from "../src/router.js";
import {
  buildSampleZipBuffer,
  buildZipBuffer,
  inspectStablecoinLogs,
  issueKitToken,
  verifyKitToken,
} from "../src/txVerifier.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

test("CNPJ Modulo-11 validation, formatting, and KYB risk scoring handle edge cases", () => {
  assert.equal(isValidCnpjDigits("00.000.000/0001-91"), true);
  assert.equal(isValidCnpjDigits("18236120000158"), true);
  assert.equal(isValidCnpjDigits("00000000000192"), false);
  assert.equal(isValidCnpjDigits("11111111111111"), false);
  assert.equal(formatCnpj("00000000000191"), "00.000.000/0001-91");
  assert.equal(formatCep("01001000"), "01001-000");

  assert.equal(validateCnpjParams({ cnpj: "00000000000191" }).ok, true);
  assert.equal(validateCnpjParams({ cnpj: "00000000000192" }).ok, false);
  assert.equal(validateCnpjParams({ cnpj: "1234" }).ok, false);

  assert.equal(validateCepParams({ cep: "01001-000", ncm: "84713012" }).ok, true);
  assert.equal(validateCepParams({ cep: "123" }).ok, false);
  assert.equal(validateCepParams({ cep: "01001000", ncm: "12" }).ok, false);

  assert.equal(validateMacroParams({ bankQuery: "Nubank", limit: 10 }).ok, true);
  assert.equal(validateMacroParams({ limit: 99 }).ok, false);

  const lowRisk = computeCnpjRiskProfile({
    status: "ATIVA",
    openedDate: "2010-01-01",
    capitalSocialBrl: 500000,
    partners: [{ name: "Alice" }],
  });
  assert.equal(lowRisk.verdict, "LOW_RISK_PASS");
  assert.equal(lowRisk.riskScore, 10);

  const highRisk = computeCnpjRiskProfile({
    status: "BAIXADA",
    openedDate: "2026-10-01",
    capitalSocialBrl: 0,
    partners: [],
  });
  assert.equal(highRisk.verdict, "HIGH_RISK_BLOCK");
  assert.ok(highRisk.riskScore >= 80);
});

test("macro rates and ISPB bank directory analytics compute deterministic metrics", () => {
  const macro = analyzeMacroAndBanks({
    taxasRaw: [
      { nome: "Selic", valor: 13.75 },
      { nome: "CDI", valor: 13.65 },
      { nome: "IPCA", valor: 4.82 },
    ],
    banksRaw: [
      { ispb: "00000000", name: "BCO DO BRASIL S.A.", code: 1, fullName: "Banco do Brasil S.A." },
      { ispb: "18236120", name: "NU PAGAMENTOS - IP", code: 260, fullName: "NU PAGAMENTOS S.A." },
    ],
    bankQuery: "260",
    limit: 5,
  });
  assert.equal(macro.benchmarks.SELIC.annualPct, 13.75);
  assert.ok(macro.benchmarks.CDI.dailyBusinessFactor252 > 0.0005);
  assert.ok(macro.realInterestRateFisherPct > 8);
  assert.equal(macro.matchedCount, 1);
  assert.equal(macro.banks[0].compeCode, "260");
  assert.equal(macro.auditReceipt.length, 64);
});

test("txVerifier ZIP builders, HMAC tokens, and Arbitrum USDT verification work", () => {
  const proZip = buildZipBuffer();
  assert.equal(proZip.readUInt32LE(0), 0x04034b50);
  const sampleZip = buildSampleZipBuffer();
  assert.equal(sampleZip.readUInt32LE(0), 0x04034b50);

  const tok = issueKitToken({ payer: "0xabc", chain: "arbitrum", tokenSymbol: "USDT", txHash: "0x1", amountUsd: 19 });
  assert.equal(verifyKitToken(tok).valid, true);
  assert.equal(verifyKitToken(`${tok}x`).valid, false);

  const transferTopic = "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";
  const logs = [
    {
      address: "0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9",
      topics: [
        transferTopic,
        "0x0000000000000000000000001111111111111111111111111111111111111111",
        `0x000000000000000000000000${PAY_TO_ADDRESS.slice(2).toLowerCase()}`,
      ],
      data: "0x" + (19_000_000).toString(16).padStart(64, "0"),
    },
  ];
  const res = inspectStablecoinLogs({ chainKey: "arbitrum", logs });
  assert.equal(res.matched, true);
  assert.equal(res.tokenSymbol, "USDT");
  assert.equal(res.amountUsd, 19);
});

test("HTTP router serves HTML/discovery/402-first/MCP/CLI endpoints cleanly", async () => {
  const srv = http.createServer((req, res) => routeRequest(req, res));
  await new Promise((resolve) => srv.listen(0, "127.0.0.1", resolve));
  const { port } = srv.address();
  const base = `http://127.0.0.1:${port}`;

  try {
    for (const p of [
      "/",
      "/report",
      "/report?mode=macro",
      "/badge.svg",
      "/icon.svg",
      "/sitemap.xml",
      "/robots.txt",
      "/llms.txt",
      "/.well-known/x402.json",
      "/.well-known/mcp.json",
      "/openapi.json",
      "/api/health",
      "/api/sample/cnpj",
      "/api/sample/cep",
      "/api/sample/macro",
      "/api/kit-manifest",
      "/api/sample-kit",
      "/guides/zero-key-brazil-cnpj-kyb-verification-api",
    ]) {
      const r = await fetch(`${base}${p}`);
      assert.equal(r.status, 200, `GET ${p} failed with ${r.status}`);
      const h = await fetch(`${base}${p}`, { method: "HEAD" });
      assert.equal(h.status, 200, `HEAD ${p} failed with ${h.status}`);
    }

    for (const paid of ["/api/brasil/cnpj", "/api/brasil/cep", "/api/brasil/macro"]) {
      const r = await fetch(`${base}${paid}`);
      assert.equal(r.status, 402, `Expected 402 on ${paid}`);
      assert.ok(r.headers.get("payment-required"), `Missing PAYMENT-REQUIRED on ${paid}`);
      const body = await r.json();
      assert.equal(body.x402Version, 2);
      assert.ok(body.extensions?.bazaar?.discoverable);
    }

    const mcpList = await fetch(`${base}/mcp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
    });
    assert.equal(mcpList.status, 200);
    const listJson = await mcpList.json();
    assert.equal(listJson.result.tools.length, 6);
    for (const t of listJson.result.tools) {
      assert.equal(t.annotations?.readOnlyHint, true);
      assert.equal(t.inputSchema?.additionalProperties, false);
    }

    const mcpSample = await fetch(`${base}/mcp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 2,
        method: "tools/call",
        params: { name: "lookup_brasil_cnpj", arguments: { sample: true } },
      }),
    });
    assert.equal(mcpSample.status, 200);
    const sampleJson = await mcpSample.json();
    assert.equal(sampleJson.result.isError, undefined);
  } finally {
    await new Promise((resolve) => srv.close(resolve));
  }

  const cliPath = path.resolve(__dirname, "..", "bin", "cli.mjs");
  const cliSample = await new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [cliPath, "--sample"], { stdio: ["ignore", "pipe", "pipe"] });
    let out = "";
    child.stdout.on("data", (d) => (out += d.toString()));
    child.on("error", reject);
    child.on("close", (code) => (code === 0 ? resolve(out) : reject(new Error(`CLI exited ${code}`))));
  });
  const parsed = JSON.parse(cliSample);
  assert.ok(parsed.cnpj?.auditReceipt);
  assert.ok(parsed.cep?.auditReceipt);
  assert.ok(parsed.macro?.auditReceipt);

  const stdioRes = await new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [cliPath, "--stdio"], { stdio: ["pipe", "pipe", "pipe"] });
    let out = "";
    child.stdout.on("data", (d) => {
      out += d.toString();
      if (out.includes("\n")) child.kill();
    });
    child.on("error", reject);
    child.on("close", () => resolve(out.trim()));
    child.stdin.write(JSON.stringify({ jsonrpc: "2.0", id: 9, method: "tools/list" }) + "\n");
  });
  assert.equal(JSON.parse(stdioRes).result.tools.length, 6);
});
