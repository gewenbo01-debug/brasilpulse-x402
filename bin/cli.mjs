#!/usr/bin/env node
/**
 * BrasilPulse x402 CLI & local stdio MCP server.
 */

import readline from "node:readline";
import { CANONICAL_URL, DEFAULT_CEP, DEFAULT_CNPJ } from "../src/config.js";
import { handleMcpRequest } from "../src/mcp.js";
import {
  getSampleCep,
  getSampleCnpj,
  getSampleMacro,
  runCepNcmLookup,
  runCnpjLookup,
  runMacroBankLookup,
} from "../src/brasilEngine.js";

function runStdioMcp() {
  const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  rl.on("line", async (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    try {
      const rpc = JSON.parse(trimmed);
      const res = await handleMcpRequest(rpc, { baseUrl: CANONICAL_URL, headers: {} });
      if (res !== null) process.stdout.write(`${JSON.stringify(res)}\n`);
    } catch (err) {
      process.stdout.write(
        `${JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32700, message: err.message } })}\n`
      );
    }
  });
}

async function main() {
  const args = process.argv.slice(2);
  if (args.includes("--stdio")) {
    runStdioMcp();
    return;
  }

  if (args.includes("--sample")) {
    console.log(
      JSON.stringify(
        {
          cnpj: getSampleCnpj(),
          cep: getSampleCep(),
          macro: getSampleMacro(),
        },
        null,
        2
      )
    );
    return;
  }

  const cnpjIdx = args.indexOf("--cnpj");
  if (cnpjIdx >= 0) {
    const cnpj = args[cnpjIdx + 1] && !args[cnpjIdx + 1].startsWith("--") ? args[cnpjIdx + 1] : DEFAULT_CNPJ;
    console.log(JSON.stringify(await runCnpjLookup({ cnpj }), null, 2));
    return;
  }

  const cepIdx = args.indexOf("--cep");
  if (cepIdx >= 0) {
    const cep = args[cepIdx + 1] && !args[cepIdx + 1].startsWith("--") ? args[cepIdx + 1] : DEFAULT_CEP;
    const ncm = args[cepIdx + 2] && !args[cepIdx + 2].startsWith("--") ? args[cepIdx + 2] : null;
    console.log(JSON.stringify(await runCepNcmLookup({ cep, ncm }), null, 2));
    return;
  }

  const mIdx = args.indexOf("--macro");
  if (mIdx >= 0) {
    const bankQuery = args[mIdx + 1] && !args[mIdx + 1].startsWith("--") ? args[mIdx + 1] : "";
    console.log(JSON.stringify(await runMacroBankLookup({ bankQuery }), null, 2));
    return;
  }

  console.log(`BrasilPulse x402 CLI (${CANONICAL_URL})
Usage:
  brasilpulse-x402 --sample
  brasilpulse-x402 --cnpj [14-digit-cnpj]
  brasilpulse-x402 --cep [8-digit-cep] [optional-ncm]
  brasilpulse-x402 --macro [bank-query]
  brasilpulse-x402 --stdio`);
}

main().catch((err) => {
  console.error(JSON.stringify({ error: err.message }));
  process.exit(1);
});
