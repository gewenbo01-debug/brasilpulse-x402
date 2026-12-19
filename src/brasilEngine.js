/**
 * Zero-API-key Brazil Corporate Due Diligence (CNPJ), CEP/IBGE/NCM & Selic/CDI/ISPB Engine.
 * Primary: BrasilAPI (brasilapi.com.br)
 * Failovers: ReceitaWS (CNPJ) & ViaCEP (CEP)
 */

import crypto from "node:crypto";
import {
  BRASILAPI_BASE,
  DEFAULT_CEP,
  DEFAULT_CNPJ,
  DEFAULT_NCM,
  RECEITAWS_BASE,
  USER_AGENT,
  VIACEP_BASE,
} from "./config.js";

const CACHE = new Map();
const CACHE_TTL_MS = 180_000;

function cacheGet(key) {
  const hit = CACHE.get(key);
  if (hit && Date.now() - hit.ts < CACHE_TTL_MS) return hit.data;
  return null;
}

function cacheSet(key, data) {
  if (CACHE.size > 400) {
    const first = CACHE.keys().next().value;
    if (first) CACHE.delete(first);
  }
  CACHE.set(key, { ts: Date.now(), data });
}

function shaReceipt(obj) {
  return crypto.createHash("sha256").update(JSON.stringify(obj)).digest("hex");
}

export function cleanDigits(raw) {
  return String(raw || "").replace(/\D/g, "");
}

export function formatCnpj(digits) {
  const d = cleanDigits(digits);
  if (d.length !== 14) return d;
  return `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 8)}/${d.slice(8, 12)}-${d.slice(12, 14)}`;
}

export function formatCep(digits) {
  const d = cleanDigits(digits);
  if (d.length !== 8) return d;
  return `${d.slice(0, 5)}-${d.slice(5, 8)}`;
}

export function isValidCnpjDigits(raw) {
  const d = cleanDigits(raw);
  if (d.length !== 14) return false;
  if (/^(\d)\1{13}$/.test(d)) return false;

  const calcDigit = (base, weights) => {
    let sum = 0;
    for (let i = 0; i < weights.length; i++) {
      sum += Number(base[i]) * weights[i];
    }
    const rem = sum % 11;
    return rem < 2 ? 0 : 11 - rem;
  };

  const w1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  const w2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  const d1 = calcDigit(d.slice(0, 12), w1);
  const d2 = calcDigit(d.slice(0, 13), w2);
  return Number(d[12]) === d1 && Number(d[13]) === d2;
}

export function validateCnpjParams(params = {}) {
  const digits = cleanDigits(params.cnpj || DEFAULT_CNPJ);
  if (digits.length !== 14) {
    return { ok: false, error: "cnpj must contain exactly 14 digits (e.g. 00000000000191)." };
  }
  if (!isValidCnpjDigits(digits)) {
    return { ok: false, error: `Invalid CNPJ Modulo-11 check digits: ${formatCnpj(digits)}` };
  }
  return { ok: true, cnpj: digits };
}

export function validateCepParams(params = {}) {
  const cep = cleanDigits(params.cep || DEFAULT_CEP);
  if (cep.length !== 8) {
    return { ok: false, error: "cep must contain exactly 8 digits (e.g. 01001000)." };
  }
  let ncm = null;
  if (params.ncm !== undefined && params.ncm !== null && String(params.ncm).trim() !== "") {
    ncm = cleanDigits(params.ncm);
    if (ncm.length < 4 || ncm.length > 8) {
      return { ok: false, error: "ncm must be 4 to 8 digits when provided (e.g. 84713012)." };
    }
  }
  return { ok: true, cep, ncm };
}

export function validateMacroParams(params = {}) {
  const bankQuery = String(params.bankQuery ?? params.bank ?? "").trim();
  if (bankQuery.length > 60) {
    return { ok: false, error: "bankQuery must be <= 60 characters." };
  }
  const limitRaw = params.limit !== undefined ? Number(params.limit) : 10;
  if (!Number.isInteger(limitRaw) || limitRaw < 1 || limitRaw > 50) {
    return { ok: false, error: "limit must be an integer between 1 and 50." };
  }
  return { ok: true, bankQuery, limit: limitRaw };
}

async function fetchJson(url, timeoutMs = 6500) {
  const res = await fetch(url, {
    headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) throw new Error(`Upstream HTTP ${res.status} from ${url}`);
  return res.json();
}

export function computeCnpjRiskProfile(record) {
  const statusText = String(record.status || "").toUpperCase();
  const isAtiva = statusText.includes("ATIVA");
  const capitalSocialBrl = Number(record.capitalSocialBrl || 0);
  const partnersCount = Array.isArray(record.partners) ? record.partners.length : 0;

  let ageYears = 0;
  if (record.openedDate) {
    const dt = new Date(record.openedDate);
    if (!Number.isNaN(dt.getTime())) {
      ageYears = Math.max(0, Number(((Date.now() - dt.getTime()) / (365.25 * 86_400_000)).toFixed(2)));
    }
  }

  let riskScore = 10; // baseline low risk for active verified corp
  const flags = [];
  if (!isAtiva) {
    riskScore += 55;
    flags.push(`NON_ACTIVE_STATUS:${statusText || "UNKNOWN"}`);
  }
  if (ageYears < 1) {
    riskScore += 18;
    flags.push("NEWLY_INCORPORATED_UNDER_1Y");
  } else if (ageYears < 3) {
    riskScore += 8;
  }
  if (capitalSocialBrl <= 0) {
    riskScore += 10;
    flags.push("ZERO_DECLARED_CAPITAL");
  }
  if (partnersCount === 0 && !String(record.legalNature || "").toLowerCase().includes("individual")) {
    riskScore += 8;
    flags.push("NO_QSA_PARTNERS_LISTED");
  }

  riskScore = Math.min(100, Math.max(0, riskScore));
  const verdict = riskScore >= 60 ? "HIGH_RISK_BLOCK" : riskScore >= 30 ? "MEDIUM_REVIEW" : "LOW_RISK_PASS";

  return {
    isAtiva,
    ageYears,
    riskScore,
    verdict,
    kybRecommendedAction: verdict === "LOW_RISK_PASS" ? "APPROVE" : verdict === "MEDIUM_REVIEW" ? "MANUAL_REVIEW" : "REJECT",
    flags,
  };
}

function normalizeBrasilApiCnpj(raw, sourceMode = "live_brasilapi") {
  const partners = Array.isArray(raw.qsa)
    ? raw.qsa.slice(0, 15).map((q) => ({
        name: q.nome_socio || "",
        role: q.qualificacao_socio || "",
        since: q.data_entrada_sociedade || null,
        ageBracket: q.faixa_etaria || null,
      }))
    : [];

  const base = {
    cnpj: cleanDigits(raw.cnpj),
    formattedCnpj: formatCnpj(raw.cnpj),
    legalName: raw.razao_social || "",
    tradeName: raw.nome_fantasia || null,
    status: raw.descricao_situacao_cadastral || "",
    statusDate: raw.data_situacao_cadastral || null,
    openedDate: raw.data_inicio_atividade || null,
    legalNature: raw.natureza_juridica || "",
    companySize: raw.porte || "",
    capitalSocialBrl: Number(raw.capital_social || 0),
    simplesNacional: Boolean(raw.opcao_pelo_simples),
    mei: Boolean(raw.opcao_pelo_mei),
    primaryCnae: {
      code: raw.cnae_fiscal ? String(raw.cnae_fiscal) : null,
      description: raw.cnae_fiscal_descricao || "",
    },
    secondaryCnaeCount: Array.isArray(raw.cnaes_secundarios) ? raw.cnaes_secundarios.length : 0,
    address: {
      street: [raw.descricao_tipo_de_logradouro, raw.logradouro].filter(Boolean).join(" ").trim(),
      number: raw.numero || "",
      complement: raw.complemento || null,
      neighborhood: raw.bairro || "",
      city: raw.municipio || "",
      ibgeCityCode: raw.codigo_municipio_ibge ? String(raw.codigo_municipio_ibge) : null,
      state: raw.uf || "",
      cep: formatCep(raw.cep || ""),
    },
    partnersCount: Array.isArray(raw.qsa) ? raw.qsa.length : 0,
    partners,
    sourceMode,
    fetchedAt: new Date().toISOString(),
  };

  const kyb = computeCnpjRiskProfile(base);
  const out = { ...base, kyb };
  return { ...out, auditReceipt: shaReceipt(out) };
}

function normalizeReceitaWsCnpj(raw) {
  const toIsoDate = (br) => {
    const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(String(br || "").trim());
    return m ? `${m[3]}-${m[2]}-${m[1]}` : null;
  };
  const partners = Array.isArray(raw.qsa)
    ? raw.qsa.slice(0, 15).map((q) => ({ name: q.nome || "", role: q.qual || "", since: null, ageBracket: null }))
    : [];
  const mainAct = Array.isArray(raw.atividade_principal) && raw.atividade_principal[0] ? raw.atividade_principal[0] : {};
  const base = {
    cnpj: cleanDigits(raw.cnpj),
    formattedCnpj: formatCnpj(raw.cnpj),
    legalName: raw.nome || "",
    tradeName: raw.fantasia || null,
    status: raw.situacao || "",
    statusDate: toIsoDate(raw.data_situacao),
    openedDate: toIsoDate(raw.abertura),
    legalNature: raw.natureza_juridica || "",
    companySize: raw.porte || "",
    capitalSocialBrl: Number(raw.capital_social || 0),
    simplesNacional: Boolean(raw.simples?.optante),
    mei: Boolean(raw.simei?.optante),
    primaryCnae: { code: mainAct.code || null, description: mainAct.text || "" },
    secondaryCnaeCount: Array.isArray(raw.atividades_secundarias) ? raw.atividades_secundarias.length : 0,
    address: {
      street: raw.logradouro || "",
      number: raw.numero || "",
      complement: raw.complemento || null,
      neighborhood: raw.bairro || "",
      city: raw.municipio || "",
      ibgeCityCode: null,
      state: raw.uf || "",
      cep: formatCep(raw.cep || ""),
    },
    partnersCount: Array.isArray(raw.qsa) ? raw.qsa.length : 0,
    partners,
    sourceMode: "live_receitaws_failover",
    fetchedAt: new Date().toISOString(),
  };
  const kyb = computeCnpjRiskProfile(base);
  const out = { ...base, kyb };
  return { ...out, auditReceipt: shaReceipt(out) };
}

export async function runCnpjLookup({ cnpj = DEFAULT_CNPJ, sample = false } = {}) {
  const chk = validateCnpjParams({ cnpj });
  if (!chk.ok) throw new Error(chk.error);
  if (sample) return getSampleCnpj();

  const cacheKey = `cnpj:${chk.cnpj}`;
  const cached = cacheGet(cacheKey);
  if (cached) return { ...cached, cacheHit: true };

  try {
    const raw = await fetchJson(`${BRASILAPI_BASE}/cnpj/v1/${chk.cnpj}`);
    const out = normalizeBrasilApiCnpj(raw, "live_brasilapi");
    cacheSet(cacheKey, out);
    return out;
  } catch (err) {
    try {
      const rw = await fetchJson(`${RECEITAWS_BASE}/${chk.cnpj}`);
      if (rw.status === "ERROR") throw new Error(rw.message || "ReceitaWS lookup error");
      const out = normalizeReceitaWsCnpj(rw);
      cacheSet(cacheKey, out);
      return out;
    } catch (fallbackErr) {
      throw new Error(`Both BrasilAPI and ReceitaWS failed for ${formatCnpj(chk.cnpj)}: ${err.message}; ${fallbackErr.message}`);
    }
  }
}

export async function runCepNcmLookup({ cep = DEFAULT_CEP, ncm = null, sample = false } = {}) {
  const chk = validateCepParams({ cep, ncm });
  if (!chk.ok) throw new Error(chk.error);
  if (sample) return getSampleCep();

  const cacheKey = `cep:${chk.cep}:ncm:${chk.ncm || "none"}`;
  const cached = cacheGet(cacheKey);
  if (cached) return { ...cached, cacheHit: true };

  let cepObj;
  try {
    const raw = await fetchJson(`${BRASILAPI_BASE}/cep/v2/${chk.cep}`);
    cepObj = {
      cep: cleanDigits(raw.cep || chk.cep),
      formattedCep: formatCep(raw.cep || chk.cep),
      street: raw.street || "",
      neighborhood: raw.neighborhood || "",
      city: raw.city || "",
      state: raw.state || "",
      ibgeCityCode: raw.ibge?.city ? String(raw.ibge.city) : null,
      ibgeStateCode: raw.ibge?.state ? String(raw.ibge.state) : null,
      timezone: raw.timezoneName || "America/Sao_Paulo",
      coordinates: raw.location?.coordinates
        ? {
            latitude: Number(raw.location.coordinates.latitude),
            longitude: Number(raw.location.coordinates.longitude),
          }
        : null,
      sourceMode: "live_brasilapi_cep_v2",
    };
  } catch {
    const vc = await fetchJson(`${VIACEP_BASE}/${chk.cep}/json/`);
    if (vc.erro) throw new Error(`CEP not found: ${formatCep(chk.cep)}`);
    cepObj = {
      cep: cleanDigits(vc.cep || chk.cep),
      formattedCep: formatCep(vc.cep || chk.cep),
      street: vc.logradouro || "",
      neighborhood: vc.bairro || "",
      city: vc.localidade || "",
      state: vc.uf || "",
      ibgeCityCode: vc.ibge ? String(vc.ibge) : null,
      ibgeStateCode: vc.ibge ? String(vc.ibge).slice(0, 2) : null,
      timezone: "America/Sao_Paulo",
      coordinates: null,
      sourceMode: "live_viacep_failover",
    };
  }

  let ncmInfo = null;
  if (chk.ncm) {
    try {
      const nr = await fetchJson(`${BRASILAPI_BASE}/ncm/v1/${chk.ncm}`);
      ncmInfo = {
        code: nr.codigo || chk.ncm,
        description: String(nr.descricao || "").replace(/<[^>]+>/g, ""),
        legalAct: [nr.tipo_ato, nr.numero_ato, nr.ano_ato].filter(Boolean).join(" / ") || null,
        validFrom: nr.data_inicio || null,
        validUntil: nr.data_fim || null,
      };
    } catch {
      const list = await fetchJson(`${BRASILAPI_BASE}/ncm/v1?search=${encodeURIComponent(chk.ncm)}`);
      const first = Array.isArray(list) && list[0] ? list[0] : null;
      ncmInfo = first
        ? {
            code: first.codigo,
            description: String(first.descricao || "").replace(/<[^>]+>/g, ""),
            legalAct: [first.tipo_ato, first.numero_ato, first.ano_ato].filter(Boolean).join(" / ") || null,
            validFrom: first.data_inicio || null,
            validUntil: first.data_fim || null,
          }
        : { code: chk.ncm, error: "NCM code not found in Receita/Siscomex table" };
    }
  }

  const out = {
    ...cepObj,
    ncm: ncmInfo,
    nfeTaxReady: Boolean(cepObj.ibgeCityCode),
    fetchedAt: new Date().toISOString(),
  };
  const finalOut = { ...out, auditReceipt: shaReceipt(out) };
  cacheSet(cacheKey, finalOut);
  return finalOut;
}

export function analyzeMacroAndBanks({ taxasRaw, banksRaw, bankQuery = "", limit = 10 }) {
  const rates = {};
  for (const row of Array.isArray(taxasRaw) ? taxasRaw : []) {
    const name = String(row.nome || "").toUpperCase();
    const val = Number(row.valor);
    if (name && Number.isFinite(val)) {
      const dailyFactor252 = Number((Math.pow(1 + val / 100, 1 / 252) - 1).toFixed(8));
      rates[name] = {
        annualPct: val,
        dailyBusinessFactor252: dailyFactor252,
        dailyBps: Number((dailyFactor252 * 10_000).toFixed(3)),
      };
    }
  }

  const selic = rates.SELIC?.annualPct ?? null;
  const ipca = rates.IPCA?.annualPct ?? null;
  const realSelicSpreadPct =
    selic !== null && ipca !== null ? Number((((1 + selic / 100) / (1 + ipca / 100) - 1) * 100).toFixed(2)) : null;

  const q = bankQuery.trim().toLowerCase();
  const banksList = Array.isArray(banksRaw) ? banksRaw : [];
  const filtered = q
    ? banksList.filter(
        (b) =>
          String(b.ispb || "").toLowerCase().includes(q) ||
          String(b.code ?? "").padStart(3, "0").includes(q) ||
          String(b.name || "").toLowerCase().includes(q) ||
          String(b.fullName || "").toLowerCase().includes(q)
      )
    : banksList;

  const matchedBanks = filtered.slice(0, limit).map((b) => ({
    ispb: b.ispb || "",
    compeCode: b.code !== null && b.code !== undefined ? String(b.code).padStart(3, "0") : null,
    shortName: b.name || "",
    fullName: b.fullName || "",
  }));

  const out = {
    benchmarks: rates,
    realInterestRateFisherPct: realSelicSpreadPct,
    totalRegisteredBanks: banksList.length,
    matchedCount: filtered.length,
    bankQuery: bankQuery || null,
    banks: matchedBanks,
    sourceMode: "live_brasilapi_bcb",
    fetchedAt: new Date().toISOString(),
  };
  return { ...out, auditReceipt: shaReceipt(out) };
}

export async function runMacroBankLookup({ bankQuery = "", limit = 10, sample = false } = {}) {
  const chk = validateMacroParams({ bankQuery, limit });
  if (!chk.ok) throw new Error(chk.error);
  if (sample) return getSampleMacro();

  const cacheKey = `macro:${chk.bankQuery.toLowerCase()}:${chk.limit}`;
  const cached = cacheGet(cacheKey);
  if (cached) return { ...cached, cacheHit: true };

  const [taxasRaw, banksRaw] = await Promise.all([
    fetchJson(`${BRASILAPI_BASE}/taxas/v1`),
    fetchJson(`${BRASILAPI_BASE}/banks/v1`),
  ]);

  const finalOut = analyzeMacroAndBanks({
    taxasRaw,
    banksRaw,
    bankQuery: chk.bankQuery,
    limit: chk.limit,
  });
  cacheSet(cacheKey, finalOut);
  return finalOut;
}

export function getSampleCnpj() {
  const base = {
    cnpj: "00000000000191",
    formattedCnpj: "00.000.000/0001-91",
    legalName: "BANCO DO BRASIL SA",
    tradeName: "DIRECAO GERAL",
    status: "ATIVA",
    statusDate: "2005-11-03",
    openedDate: "1966-08-01",
    legalNature: "Sociedade de Economia Mista",
    companySize: "DEMAIS",
    capitalSocialBrl: 120000000000,
    simplesNacional: false,
    mei: false,
    primaryCnae: { code: "6422100", description: "Bancos múltiplos, com carteira comercial" },
    secondaryCnaeCount: 1,
    address: {
      street: "QUADRA SAUN QUADRA 5 LOTE B TORRE I II III",
      number: "SN",
      complement: "ANDAR 1 A 16 SALA 101 A 1601",
      neighborhood: "ASA NORTE",
      city: "BRASILIA",
      ibgeCityCode: "5300108",
      state: "DF",
      cep: "70040-912",
    },
    partnersCount: 12,
    partners: [{ name: "TARCIANA PAULA GOMES MEDEIROS", role: "Presidente", since: "2023-01-16", ageBracket: "41-50" }],
    sourceMode: "calibrated_sample",
    fetchedAt: "2026-12-19T03:00:00.000Z",
  };
  const kyb = computeCnpjRiskProfile(base);
  const out = { ...base, kyb };
  return { ...out, auditReceipt: shaReceipt(out) };
}

export function getSampleCep() {
  const out = {
    cep: "01001000",
    formattedCep: "01001-000",
    street: "Praça da Sé",
    neighborhood: "Sé",
    city: "São Paulo",
    state: "SP",
    ibgeCityCode: "3550308",
    ibgeStateCode: "35",
    timezone: "America/Sao_Paulo",
    coordinates: { latitude: -23.5475, longitude: -46.63611 },
    ncm: {
      code: "8471.30.12",
      description: "De peso inferior a 3,5 kg, com tela de área superior a 140 cm2, mas inferior a 560 cm2",
      legalAct: "Res Gecex / 272 / 2021",
      validFrom: "2022-04-01",
      validUntil: "9999-12-31",
    },
    nfeTaxReady: true,
    sourceMode: "calibrated_sample",
    fetchedAt: "2026-12-19T03:00:00.000Z",
  };
  return { ...out, auditReceipt: shaReceipt(out) };
}

export function getSampleMacro() {
  return analyzeMacroAndBanks({
    taxasRaw: [
      { nome: "Selic", valor: 13.75 },
      { nome: "CDI", valor: 13.65 },
      { nome: "IPCA", valor: 4.82 },
    ],
    banksRaw: [
      { ispb: "00000000", name: "BCO DO BRASIL S.A.", code: 1, fullName: "Banco do Brasil S.A." },
      { ispb: "18236120", name: "NU PAGAMENTOS - IP", code: 260, fullName: "NU PAGAMENTOS S.A. - INSTITUICAO DE PAGAMENTO" },
      { ispb: "60701190", name: "ITAÚ UNIBANCO S.A.", code: 341, fullName: "ITAÚ UNIBANCO S.A." },
    ],
    bankQuery: "",
    limit: 3,
  });
}
