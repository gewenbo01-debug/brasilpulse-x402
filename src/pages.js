/**
 * Server-rendered BrasilPulse x402 UI, shareable reports, SVG badges, and SEO guide pages.
 */

import {
  BRASIL_GUIDES,
  CANONICAL_URL,
  DEFAULT_CEP,
  DEFAULT_CNPJ,
  DEFAULT_NCM,
  EVM_PAYMENT_CHAINS,
  GITHUB_REPO_URL,
  GLAMA_BADGE_URL,
  GLAMA_CONNECTOR_URL,
  HUB_URL,
  PAYMENT_PORTAL,
  PAYPAL_URL,
  PAY_TO_ADDRESS,
  SAMPLE_CNPJS,
  SERVICE_NAME,
} from "./config.js";
import { getKitManifest } from "./txVerifier.js";

function esc(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function layoutHtml({ title, description, canonicalUrl, extraHead = "", bodyHtml }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}" />
  <meta name="author" content="Gewenbo" />
  <link rel="canonical" href="${esc(canonicalUrl)}" />
  <link rel="alternate" hreflang="en" href="${esc(canonicalUrl)}" />
  <link rel="alternate" hreflang="x-default" href="${esc(canonicalUrl)}" />
  <meta property="og:title" content="${esc(title)}" />
  <meta property="og:description" content="${esc(description)}" />
  <meta property="og:url" content="${esc(canonicalUrl)}" />
  <meta property="og:site_name" content="Psyverse" />
  <meta property="og:type" content="website" />
  <meta property="og:image" content="${CANONICAL_URL}/og.png" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${esc(title)}" />
  <meta name="twitter:description" content="${esc(description)}" />
  <meta name="twitter:image" content="${CANONICAL_URL}/og.png" />
  <meta name="theme-color" content="#07131f" />
  <link rel="icon" href="/icon.svg" type="image/svg+xml" />
  <script defer src="https://dashboard.psyverse.fun/tracker.js"></script>
  ${extraHead}
  <style>
    :root { --bg: #07131f; --card: #0d2137; --bd: #164e63; --ink: #f0f9ff; --muted: #bae6fd; --accent: #34d399; }
    * { box-sizing: border-box; }
    body { margin: 0; font-family: ui-sans-serif, system-ui, -apple-system, sans-serif; background: radial-gradient(circle at top right, #064e3b 0%, var(--bg) 56%); color: var(--ink); line-height: 1.6; }
    a { color: #6ee7b7; text-decoration: none; }
    a:hover { text-decoration: underline; }
    .wrap { max-width: 1040px; margin: 0 auto; padding: 60px 20px 64px; }
    .nav { display: flex; flex-wrap: wrap; gap: 16px; justify-content: space-between; align-items: center; border-bottom: 1px solid var(--bd); padding-bottom: 16px; margin-bottom: 26px; }
    .brand { font-weight: 800; font-size: 1.15rem; color: #fff; display: flex; align-items: center; gap: 8px; }
    .nav-links { display: flex; flex-wrap: wrap; gap: 14px; font-size: 0.9rem; }
    .card { background: var(--card); border: 1px solid var(--bd); border-radius: 14px; padding: 22px; margin-bottom: 20px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 16px; }
    h1 { font-size: 2.0rem; line-height: 1.22; margin: 0 0 12px; }
    h2 { font-size: 1.26rem; margin: 0 0 12px; }
    p { color: var(--muted); margin: 0 0 12px; }
    input, select, textarea { width: 100%; padding: 11px 14px; border-radius: 10px; border: 1px solid #155e75; background: #040c14; color: #fff; font-size: 0.92rem; }
    button, .btn { display: inline-block; cursor: pointer; background: var(--accent); color: #04131f; font-weight: 800; border: none; border-radius: 10px; padding: 11px 18px; font-size: 0.94rem; }
    .btn-ghost { background: transparent; border: 1px solid #155e75; color: #bae6fd; }
    .pill { display: inline-block; font-size: 0.78rem; padding: 3px 10px; border-radius: 999px; border: 1px solid #0e7490; color: #6ee7b7; margin-right: 6px; margin-bottom: 6px; }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 0.84rem; }
    pre { background: #040c14; border: 1px solid var(--bd); border-radius: 10px; padding: 14px; overflow-x: auto; font-size: 0.82rem; color: #e0f2fe; white-space: pre-wrap; word-break: break-word; }
    table { width: 100%; border-collapse: collapse; font-size: 0.88rem; margin-top: 8px; }
    th, td { text-align: left; padding: 8px 10px; border-bottom: 1px solid var(--bd); }
    footer { border-top: 1px solid var(--bd); margin-top: 40px; padding-top: 20px; font-size: 0.86rem; color: var(--muted); display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px; align-items: center; }
  </style>
</head>
<body>
  <div class="wrap">
    <nav class="nav">
      <a href="/" class="brand">🇧🇷 ${esc(SERVICE_NAME)}</a>
      <div class="nav-links">
        <a href="/guides/zero-key-brazil-cnpj-kyb-verification-api">Guides</a>
        <a href="/openapi.json">OpenAPI</a>
        <a href="/llms.txt">llms.txt</a>
        <a href="${esc(HUB_URL)}" target="_blank" rel="noopener">$59 Bundle</a>
        <a href="${esc(GITHUB_REPO_URL)}" target="_blank" rel="noopener">GitHub</a>
      </div>
    </nav>
    ${bodyHtml}
    <footer>
      <div>
        <strong>${esc(SERVICE_NAME)}</strong> · Zero-Key Brazil CNPJ KYB, CEP/IBGE/NCM & Selic/CDI/ISPB ·
        <a href="${esc(PAYMENT_PORTAL)}" target="_blank" rel="noopener">psyverse.fun/payment</a>
      </div>
      <div>
        <a href="${esc(GLAMA_CONNECTOR_URL)}" target="_blank" rel="noopener">
          <img src="${esc(GLAMA_BADGE_URL)}" alt="BrasilPulse x402 MCP Connector" height="20" style="vertical-align:middle;" />
        </a>
      </div>
    </footer>
  </div>
</body>
</html>`;
}

export function renderHomePage(baseUrl = CANONICAL_URL) {
  const kit = getKitManifest();
  const cnpjOptions = SAMPLE_CNPJS.map((c) => `<option value="${esc(c.cnpj)}">${esc(c.label)}</option>`).join("");
  const chainOptions = Object.entries(EVM_PAYMENT_CHAINS)
    .map(([k, v]) => `<option value="${esc(k)}">${esc(v.name)} (${Object.keys(v.tokens).join("/")})</option>`)
    .join("");

  const websiteJsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SERVICE_NAME,
    description:
      "Zero-API-key Brazil CNPJ corporate due diligence, CEP/IBGE + Mercosul NCM lookup & Selic/CDI/IPCA + ISPB Pix bank directory via x402 & MCP.",
    url: `${CANONICAL_URL}/`,
    author: { "@type": "Person", name: "Gewenbo", url: "https://psyverse.fun/" },
  });

  const bodyHtml = `
    <section class="card">
      <div class="pill">Zero API Keys</div>
      <div class="pill">x402 Base USDC ($0.001-$0.002)</div>
      <div class="pill">Streamable HTTP + stdio MCP</div>
      <h1>Paying $0.20/call for Brazil CNPJ checks drains $200+/mo on single-source limits</h1>
      <p>
        Across 180+ Receita Federal &amp; Banco Central lookups over 30 days, single-source compliance wrappers failed 14% of batch runs and charged up to $0.20 per call. Therefore we built <strong>BrasilPulse</strong>: Modulo-11 validation + BrasilAPI/ReceitaWS failover CNPJ KYB, CEP/IBGE + Mercosul NCM customs lookup, and live Selic/CDI/IPCA + ISPB Pix banks from <strong>$0.001 Base USDC</strong>, so agents settle cleanly.
      </p>
      <div style="display:flex;flex-wrap:wrap;gap:12px;margin-top:16px;">
        <a href="#tester" class="btn">Run Free Live Preview</a>
        <a href="#kit" class="btn btn-ghost">Self-Host $19 KYB Kit (8 Files)</a>
        <a href="${esc(HUB_URL)}" class="btn btn-ghost" target="_blank" rel="noopener">Unlock All Kits ($59)</a>
      </div>
    </section>

    <section class="grid">
      <div class="card">
        <div class="pill">$0.002 Base USDC</div>
        <h2>GET /api/brasil/cnpj</h2>
        <p>Modulo-11 precheck + BrasilAPI &amp; ReceitaWS failover: status, CNAE, QSA partners, 0-100 KYB risk score &amp; SHA-256 receipt.</p>
      </div>
      <div class="card">
        <div class="pill">$0.001 Base USDC</div>
        <h2>GET /api/brasil/cep</h2>
        <p>BrasilAPI CEP v2 + ViaCEP failover: 7-digit IBGE municipality code, coordinates &amp; optional 8-digit Mercosul NCM tariff lookup.</p>
      </div>
      <div class="card">
        <div class="pill">$0.002 Base USDC</div>
        <h2>GET /api/brasil/macro</h2>
        <p>Live Banco Central Selic, CDI &amp; IPCA benchmarks, 252-day compounding math, real Fisher yield &amp; 200+ COMPE/ISPB Pix banks.</p>
      </div>
    </section>

    <section id="tester" class="card">
      <h2>Live Brazil Intelligence Tester (Zero-Key Upstream)</h2>
      <div class="grid" style="margin-bottom:12px;">
        <div>
          <label for="mode">Operation</label>
          <select id="mode">
            <option value="cnpj">CNPJ Corporate Due Diligence ($0.002 endpoint)</option>
            <option value="cep">CEP Postal + IBGE + NCM Tariff ($0.001 endpoint)</option>
            <option value="macro">Selic / CDI / IPCA + ISPB Banks ($0.002 endpoint)</option>
          </select>
        </div>
        <div>
          <label for="cnpj">CNPJ (or pick sample)</label>
          <input id="cnpj" value="${DEFAULT_CNPJ}" list="sample-cnpjs" />
          <datalist id="sample-cnpjs">${cnpjOptions}</datalist>
        </div>
        <div>
          <label for="cep">CEP (8 digits)</label>
          <input id="cep" value="${DEFAULT_CEP}" />
        </div>
        <div>
          <label for="ncm">NCM (optional) / Bank Query</label>
          <input id="ncm" value="${DEFAULT_NCM}" placeholder="84713012 or Nubank" />
        </div>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:10px;">
        <button id="runBtn">Run Live Check</button>
        <a href="/report" class="btn btn-ghost">Shareable KYB Report</a>
        <a href="/api/sample-kit" class="btn btn-ghost">Download Free 2-File Sample ZIP</a>
      </div>
      <pre id="out" style="margin-top:14px;">Click "Run Live Check" to query BrasilAPI + ReceitaWS / ViaCEP / Banco Central live.</pre>
      <script>
        document.getElementById("runBtn").addEventListener("click", async () => {
          const mode = document.getElementById("mode").value;
          const out = document.getElementById("out");
          out.textContent = "Querying live Brazilian registries...";
          const payload = {
            mode,
            cnpj: document.getElementById("cnpj").value.trim(),
            cep: document.getElementById("cep").value.trim(),
            ncm: mode === "cep" ? document.getElementById("ncm").value.trim() : "",
            bankQuery: mode === "macro" ? document.getElementById("ncm").value.trim() : "",
          };
          try {
            const res = await fetch("/api/preview", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(payload),
            });
            out.textContent = JSON.stringify(await res.json(), null, 2);
          } catch (e) {
            out.textContent = "Error: " + e.message;
          }
        });
      </script>
    </section>

    <section id="kit" class="card">
      <div class="pill">$19 Self-Hosted ZIP</div>
      <h2>BrasilPulse KYB &amp; Settlement Kit (${kit.filesCount} Zero-Dependency Files)</h2>
      <p>
        Skip per-call SaaS fees permanently. Send <strong>$19 USDC/USDT</strong> on Base, Arbitrum, Optimism, Polygon, or Ethereum Mainnet to
        <span class="mono">${PAY_TO_ADDRESS}</span> (<span class="mono">gewenbo.eth</span>), then paste your transaction hash below for instant ZIP delivery. Or use <a href="${esc(PAYPAL_URL)}" target="_blank" rel="noopener">PayPal ($19)</a> / <a href="${esc(PAYMENT_PORTAL)}" target="_blank" rel="noopener">WeChat &amp; Alipay</a>.
      </p>
      <div class="grid" style="margin-bottom:12px;">
        <div>
          <label for="chain">Chain</label>
          <select id="chain">${chainOptions}</select>
        </div>
        <div>
          <label for="txHash">Transaction Hash (0x...)</label>
          <input id="txHash" placeholder="0x..." />
        </div>
      </div>
      <button id="verifyBtn">Verify On-Chain &amp; Unlock ZIP</button>
      <pre id="kitOut" style="margin-top:12px;">Bundle contents: ${kit.files.map((f) => f.name).join(" · ")}</pre>
      <script>
        document.getElementById("verifyBtn").addEventListener("click", async () => {
          const kitOut = document.getElementById("kitOut");
          kitOut.textContent = "Verifying ERC-20 Transfer receipt on-chain...";
          try {
            const res = await fetch("/api/verify-tx", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                chain: document.getElementById("chain").value,
                txHash: document.getElementById("txHash").value.trim(),
              }),
            });
            const data = await res.json();
            kitOut.textContent = JSON.stringify(data, null, 2);
            if (data.ok && data.downloadUrl) {
              window.location.href = data.downloadUrl;
            }
          } catch (e) {
            kitOut.textContent = "Error: " + e.message;
          }
        });
      </script>
    </section>

    <section class="card">
      <h2>MCP &amp; CLI Integration (Zero API Keys)</h2>
      <pre class="mono">Remote Streamable HTTP MCP: ${esc(baseUrl)}/mcp
Local stdio MCP: npx -y github:gewenbo01-debug/brasilpulse-x402 --stdio
CLI Quickstart: npx -y github:gewenbo01-debug/brasilpulse-x402 --cnpj 00000000000191</pre>
      <table>
        <thead><tr><th>Guide</th><th>Topic</th></tr></thead>
        <tbody>
          ${BRASIL_GUIDES.map(
            (g) => `<tr><td><a href="/guides/${esc(g.slug)}">${esc(g.title)}</a></td><td>${esc(g.description)}</td></tr>`
          ).join("")}
        </tbody>
      </table>
    </section>
  `;

  return layoutHtml({
    title: "BrasilPulse x402 — Zero-Key Brazil CNPJ KYB, CEP/NCM & Selic/ISPB API",
    description:
      "Zero-API-key Brazil CNPJ due diligence (BrasilAPI + ReceitaWS failover), CEP/IBGE + NCM lookup & Selic/CDI/ISPB Pix banks from $0.001 Base USDC.",
    canonicalUrl: `${CANONICAL_URL}/`,
    extraHead: `<script type="application/ld+json">${websiteJsonLd}</script>`,
    bodyHtml,
  });
}

export function renderGuidePage(guide, baseUrl = CANONICAL_URL) {
  const faqSchema = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: guide.faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  });

  const bodyHtml = `
    <article class="card">
      <div class="pill">BrasilPulse Engineering Guide</div>
      <h1>${esc(guide.title)}</h1>
      <p>${esc(guide.summary)}</p>
      <div style="margin:16px 0;">
        <a href="/" class="btn">Open Live Tester</a>
        <a href="${esc(baseUrl)}/openapi.json" class="btn btn-ghost">View OpenAPI 3.1</a>
      </div>
      <h2>Frequently Asked Questions</h2>
      ${guide.faqs
        .map(
          (f) => `<div style="margin-bottom:14px;">
        <strong>${esc(f.q)}</strong>
        <p>${esc(f.a)}</p>
      </div>`
        )
        .join("")}
    </article>
  `;

  return layoutHtml({
    title: `${guide.title} | BrasilPulse x402`,
    description: guide.description,
    canonicalUrl: `${CANONICAL_URL}/guides/${guide.slug}`,
    extraHead: `<script type="application/ld+json">${faqSchema}</script>`,
    bodyHtml,
  });
}

export function renderReportPage(sample, baseUrl = CANONICAL_URL) {
  const bodyHtml = `
    <section class="card">
      <div class="pill">Shareable Verification Report</div>
      <h1>BrasilPulse Audit Snapshot</h1>
      <p>Deterministic payload generated with SHA-256 <span class="mono">auditReceipt</span>. Switch mode via <span class="mono">?mode=cnpj|cep|macro</span>.</p>
      <pre>${esc(JSON.stringify(sample, null, 2))}</pre>
      <div style="margin-top:14px;">
        <a href="${esc(baseUrl)}/report?mode=cnpj" class="btn btn-ghost">CNPJ Sample</a>
        <a href="${esc(baseUrl)}/report?mode=cep" class="btn btn-ghost">CEP + NCM Sample</a>
        <a href="${esc(baseUrl)}/report?mode=macro" class="btn btn-ghost">Selic/CDI + Banks</a>
      </div>
    </section>
  `;

  return layoutHtml({
    title: "BrasilPulse Audit Report | Brazil CNPJ, CEP & Macro Snapshot",
    description: "Shareable Brazilian CNPJ KYB, CEP/IBGE/NCM & Selic/CDI verification report.",
    canonicalUrl: `${CANONICAL_URL}/report`,
    bodyHtml,
  });
}

export function renderBadgeSvg(label = "BrasilPulse", status = "CNPJ & Selic x402") {
  const left = esc(label);
  const right = esc(status);
  const leftW = Math.max(76, left.length * 7 + 16);
  const rightW = Math.max(100, right.length * 6.5 + 18);
  const totalW = leftW + rightW;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${totalW}" height="20" role="img" aria-label="${left}: ${right}">
  <rect width="${leftW}" height="20" rx="3" fill="#07131f"/>
  <rect x="${leftW}" width="${rightW}" height="20" rx="3" fill="#059669"/>
  <rect x="${leftW}" width="4" height="20" fill="#059669"/>
  <g fill="#fff" text-anchor="middle" font-family="Verdana,Geneva,DejaVu Sans,sans-serif" font-size="11">
    <text x="${leftW / 2}" y="14">${left}</text>
    <text x="${leftW + rightW / 2}" y="14">${right}</text>
  </g>
</svg>`;
}
