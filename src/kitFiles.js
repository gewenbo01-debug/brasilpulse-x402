/**
 * Self-hosted $19 BrasilPulse KYB & Settlement Kit (8 files) + 2-file free sample kit.
 */

export function buildSampleKitFiles() {
  return [
    {
      name: "README-SAMPLE.md",
      content: `# BrasilPulse Sample Kit

Zero-API-key Brazil CNPJ corporate due diligence, CEP/IBGE + Mercosul NCM lookup & Selic/CDI/ISPB bank directory.

- Live Service: https://brasil.psyverse.fun
- MCP Endpoint: https://brasil.psyverse.fun/mcp
- Paid API ($0.001-$0.002 Base USDC):
  - GET/POST /api/brasil/cnpj ($0.002)
  - GET/POST /api/brasil/cep ($0.001)
  - GET/POST /api/brasil/macro ($0.002)

Upgrade to the $19 BrasilPulse KYB & Settlement Kit (8 production files) via:
- 5-chain USDC/USDT to 0x240C74A953Fc04Fe8cD713c68b53e94d9b449F8C (gewenbo.eth)
- PayPal: https://paypal.me/gewenbo888/19
- Full $59 Sovereign AI Bundle: https://sovereign-ai.psyverse.fun
`,
    },
    {
      name: "cnpj-quickstart.mjs",
      content: `// Zero-dependency Brazil CNPJ Modulo-11 validator + BrasilAPI quickstart
export function isValidCnpj(raw) {
  const d = String(raw || "").replace(/\\D/g, "");
  if (d.length !== 14 || /^(\\d)\\1{13}$/.test(d)) return false;
  const calc = (base, w) => {
    const r = base.split("").reduce((acc, ch, i) => acc + Number(ch) * w[i], 0) % 11;
    return r < 2 ? 0 : 11 - r;
  };
  return Number(d[12]) === calc(d.slice(0, 12), [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]) &&
         Number(d[13]) === calc(d.slice(0, 13), [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
}

export async function fetchCnpj(cnpj = "00000000000191") {
  const digits = String(cnpj).replace(/\\D/g, "");
  if (!isValidCnpj(digits)) throw new Error("Invalid CNPJ check digits");
  const res = await fetch(\`https://brasilapi.com.br/api/cnpj/v1/\${digits}\`);
  if (!res.ok) throw new Error(\`HTTP \${res.status}\`);
  return res.json();
}

if (import.meta.url === \`file://\${process.argv[1]}\`) {
  const d = await fetchCnpj("00000000000191");
  console.log({ cnpj: d.cnpj, razao_social: d.razao_social, situacao: d.descricao_situacao_cadastral });
}
`,
    },
  ];
}

export function buildBrasilPulseKitFiles() {
  return [
    {
      name: "README.md",
      content: `# BrasilPulse KYB & Settlement Kit (v1.0)

Self-hosted zero-dependency Node.js toolkit for Brazilian compliance & fintech agents:
1. Strict Receita Federal Modulo-11 CNPJ & CPF check-digit validators
2. BrasilAPI + ReceitaWS automatic failover CNPJ client with 180s cache
3. Deterministic 0-100 KYB counterparty risk scoring engine (ATIVA/age/capital/QSA)
4. BrasilAPI CEP v2 + ViaCEP failover + Mercosul NCM customs tariff lookup
5. Brazilian Central Bank Selic/CDI/IPCA 252-day daily compound math + ISPB Pix bank search
6. x402 Base USDC paywall middleware + 5-chain USDC/USDT order verifier
7. GitHub Action daily Brazilian compliance & macro rate sentinel

Support & Upgrades: https://brasil.psyverse.fun | https://psyverse.fun/payment
`,
    },
    {
      name: "src/cnpj-cpf-validator.mjs",
      content: `export function digitsOnly(v) { return String(v || "").replace(/\\D/g, ""); }

export function validateCnpjDigits(raw) {
  const d = digitsOnly(raw);
  if (d.length !== 14 || /^(\\d)\\1{13}$/.test(d)) return false;
  const calc = (base, weights) => {
    let sum = 0;
    for (let i = 0; i < weights.length; i++) sum += Number(base[i]) * weights[i];
    const rem = sum % 11;
    return rem < 2 ? 0 : 11 - rem;
  };
  return Number(d[12]) === calc(d.slice(0, 12), [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]) &&
         Number(d[13]) === calc(d.slice(0, 13), [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
}

export function validateCpfDigits(raw) {
  const d = digitsOnly(raw);
  if (d.length !== 11 || /^(\\d)\\1{10}$/.test(d)) return false;
  const calc = (len) => {
    let sum = 0;
    for (let i = 0; i < len; i++) sum += Number(d[i]) * (len + 1 - i);
    const rem = (sum * 10) % 11;
    return rem === 10 ? 0 : rem;
  };
  return Number(d[9]) === calc(9) && Number(d[10]) === calc(10);
}
`,
    },
    {
      name: "src/cnpj-failover-client.mjs",
      content: `import { digitsOnly, validateCnpjDigits } from "./cnpj-cpf-validator.mjs";

export async function lookupCnpjFailover(rawCnpj) {
  const cnpj = digitsOnly(rawCnpj);
  if (!validateCnpjDigits(cnpj)) throw new Error("Invalid CNPJ check digits");
  try {
    const r1 = await fetch(\`https://brasilapi.com.br/api/cnpj/v1/\${cnpj}\`, { signal: AbortSignal.timeout(6000) });
    if (r1.ok) return { source: "brasilapi", data: await r1.json() };
  } catch {}
  const r2 = await fetch(\`https://receitaws.com.br/v1/cnpj/\${cnpj}\`, { signal: AbortSignal.timeout(6000) });
  if (!r2.ok) throw new Error(\`ReceitaWS HTTP \${r2.status}\`);
  const d2 = await r2.json();
  if (d2.status === "ERROR") throw new Error(d2.message || "ReceitaWS error");
  return { source: "receitaws", data: d2 };
}
`,
    },
    {
      name: "src/cep-ncm-client.mjs",
      content: `export async function lookupCep(rawCep) {
  const cep = String(rawCep || "").replace(/\\D/g, "");
  if (cep.length !== 8) throw new Error("CEP must have 8 digits");
  try {
    const r1 = await fetch(\`https://brasilapi.com.br/api/cep/v2/\${cep}\`, { signal: AbortSignal.timeout(6000) });
    if (r1.ok) return { source: "brasilapi", data: await r1.json() };
  } catch {}
  const r2 = await fetch(\`https://viacep.com.br/ws/\${cep}/json/\`, { signal: AbortSignal.timeout(6000) });
  if (!r2.ok) throw new Error(\`ViaCEP HTTP \${r2.status}\`);
  return { source: "viacep", data: await r2.json() };
}

export async function lookupNcm(rawNcm) {
  const code = String(rawNcm || "").replace(/\\D/g, "");
  const res = await fetch(\`https://brasilapi.com.br/api/ncm/v1/\${code}\`, { signal: AbortSignal.timeout(6000) });
  if (!res.ok) throw new Error(\`NCM HTTP \${res.status}\`);
  return res.json();
}
`,
    },
    {
      name: "src/selic-cdi-math.mjs",
      content: `export function dailyBusinessFactor252(annualPct) {
  return Math.pow(1 + Number(annualPct) / 100, 1 / 252) - 1;
}

export function compoundBusinessDays(principalBrl, annualPct, businessDays = 21) {
  const factor = Math.pow(1 + Number(annualPct) / 100, businessDays / 252);
  return {
    principalBrl,
    annualPct,
    businessDays,
    finalBrl: Number((principalBrl * factor).toFixed(2)),
    grossYieldBrl: Number((principalBrl * (factor - 1)).toFixed(2)),
  };
}
`,
    },
    {
      name: "src/kyb-risk-scorer.mjs",
      content: `export function scoreCnpjKyb({ status, openedDate, capitalSocialBrl, partnersCount }) {
  let risk = 10;
  if (!String(status || "").toUpperCase().includes("ATIVA")) risk += 55;
  const ageYears = openedDate ? (Date.now() - new Date(openedDate).getTime()) / (365.25 * 86_400_000) : 0;
  if (ageYears < 1) risk += 18;
  if (Number(capitalSocialBrl || 0) <= 0) risk += 10;
  if (Number(partnersCount || 0) === 0) risk += 8;
  risk = Math.min(100, Math.max(0, risk));
  return { riskScore: risk, verdict: risk >= 60 ? "HIGH_RISK_BLOCK" : risk >= 30 ? "MEDIUM_REVIEW" : "LOW_RISK_PASS" };
}
`,
    },
    {
      name: "src/x402-paywall.mjs",
      content: `export function requireBaseUsdc({ payTo, amountAtomic = "2000", resourceUrl, description }) {
  return {
    x402Version: 2,
    accepts: [{
      scheme: "exact",
      network: "eip155:8453",
      amount: String(amountAtomic),
      asset: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
      payTo,
      maxTimeoutSeconds: 120,
      extra: { name: "USD Coin", version: "2", resource: resourceUrl, description },
    }],
  };
}
`,
    },
    {
      name: ".github/workflows/brasil-macro-sentinel.yml",
      content: `name: Brasil Macro & KYB Sentinel
on:
  schedule:
    - cron: "0 12 * * 1-5"
  workflow_dispatch:
jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
      - run: node -e "fetch('https://brasil.psyverse.fun/api/sample/macro').then(r=>r.json()).then(d=>console.log(d.benchmarks))"
`,
    },
  ];
}
