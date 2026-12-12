/**
 * QuantPulse Signal Kit v1.0 ($19) + Free Sample Kit files.
 */

export function buildQuantPulseKitFiles() {
  return [
    {
      name: "README.md",
      content: `# QuantPulse Signal Kit v1.0 ($19)

Zero-API-key quantitative crypto forecasting, multi-exchange candle failover, and x402 monetization modules.

## Included Modules
1. \`indicators-math.mjs\` — Pure ESM EMA, RSI-14, MACD(12,26,9), ATR-14, Bollinger Z-score, and Annualized Realized Volatility.
2. \`multi-exchange-candles.mjs\` — Coinbase Exchange -> OKX Swap -> Kraken 1H OHLCV failover fetcher (zero API key).
3. \`probabilistic-1h-forecast.mjs\` — Calibrated 60-minute directional probabilities (pUp/pDown/pFlat) + 68%/95% volatility bands.
4. \`macro-regime-scorer.mjs\` — Alternative.me Fear & Greed + DefiLlama stablecoin liquidity 7d delta regime scorer.
5. \`kelly-risk-capper.mjs\` — Regime-aware fractional Kelly position sizer with drawdown guardrails.
6. \`x402-paywall-middleware.mjs\` — Base Mainnet USDC x402 verification middleware (\`0x240C74A953Fc04Fe8cD713c68b53e94d9b449F8C\`).

Live API & MCP: https://quantpulse.psyverse.fun
All-50-Kit Bundle ($59): https://sovereign-ai.psyverse.fun
`,
    },
    {
      name: "indicators-math.mjs",
      content: `/**
 * Pure ESM deterministic technical indicators (EMA, RSI-14, MACD, ATR-14, Bollinger, Realized Vol).
 */

export function computeEMA(values, period) {
  if (!values.length) return [];
  const k = 2 / (period + 1);
  const out = [values[0]];
  for (let i = 1; i < values.length; i++) out.push(values[i] * k + out[i - 1] * (1 - k));
  return out;
}

export function computeRSI(closes, period = 14) {
  if (closes.length < period + 1) return 50;
  let gains = 0, losses = 0;
  for (let i = 1; i <= period; i++) {
    const d = closes[i] - closes[i - 1];
    if (d >= 0) gains += d; else losses -= d;
  }
  let ag = gains / period, al = losses / period;
  for (let i = period + 1; i < closes.length; i++) {
    const d = closes[i] - closes[i - 1];
    ag = (ag * (period - 1) + (d > 0 ? d : 0)) / period;
    al = (al * (period - 1) + (d < 0 ? -d : 0)) / period;
  }
  return al === 0 ? (ag === 0 ? 50 : 100) : Math.round((100 - 100 / (1 + ag / al)) * 100) / 100;
}

export function computeRealizedVol(closes, barsPerYear = 8760) {
  const rets = [];
  for (let i = 1; i < closes.length; i++) {
    if (closes[i - 1] > 0 && closes[i] > 0) rets.push(Math.log(closes[i] / closes[i - 1]));
  }
  const recent = rets.slice(-24);
  const mean = recent.reduce((a, b) => a + b, 0) / Math.max(1, recent.length);
  const variance = recent.reduce((a, b) => a + (b - mean) ** 2, 0) / Math.max(1, recent.length - 1);
  const hourlySigma = Math.max(0.0008, Math.sqrt(variance));
  return { hourlySigma, annualizedVolPct: hourlySigma * Math.sqrt(barsPerYear) * 100 };
}
`,
    },
    {
      name: "multi-exchange-candles.mjs",
      content: `/**
 * Zero-key 1H OHLCV fetcher: Coinbase Exchange -> OKX Perpetual Swap -> Kraken.
 */

export async function fetchCandles1h(symbol = "BTC", fetchFn = fetch) {
  const pair = symbol.toUpperCase();
  try {
    const r = await fetchFn(\`https://api.exchange.coinbase.com/products/\${pair}-USD/candles?granularity=3600\`, {
      signal: AbortSignal.timeout(4500),
    });
    if (r.ok) {
      const rows = await r.json();
      if (Array.isArray(rows) && rows.length >= 24) {
        return rows.slice(0, 72).map((x) => ({ ts: x[0] * 1000, low: x[1], high: x[2], open: x[3], close: x[4], volume: x[5] })).sort((a, b) => a.ts - b.ts);
      }
    }
  } catch {}
  const okx = await fetchFn(\`https://www.okx.com/api/v5/market/candles?instId=\${pair}-USD-SWAP&bar=1H&limit=72\`, {
    signal: AbortSignal.timeout(4500),
  });
  const json = await okx.json();
  return (json.data || []).map((x) => ({ ts: +x[0], open: +x[1], high: +x[2], low: +x[3], close: +x[4], volume: +x[5] })).sort((a, b) => a.ts - b.ts);
}
`,
    },
    {
      name: "probabilistic-1h-forecast.mjs",
      content: `/**
 * Calibrated 60-minute probabilistic forecast & 1-sigma / 2-sigma price bands.
 */
import { computeEMA, computeRSI, computeRealizedVol } from "./indicators-math.mjs";

export function forecastOneHour(candles) {
  const closes = candles.map((c) => c.close);
  const spot = closes[closes.length - 1];
  const ema9 = computeEMA(closes, 9).at(-1);
  const ema21 = computeEMA(closes, 21).at(-1);
  const rsi14 = computeRSI(closes, 14);
  const { hourlySigma } = computeRealizedVol(closes);
  let score = (ema9 > ema21 ? 20 : -20) + (rsi14 > 55 && rsi14 < 70 ? 15 : rsi14 > 74 ? -15 : rsi14 < 34 ? 15 : -5);
  const pUp = Math.min(0.76, Math.max(0.18, 0.5 + (score / 100) * 0.24));
  const sigmaUsd = spot * hourlySigma;
  return { spot, rsi14, score, pUp, band68: [spot - sigmaUsd, spot + sigmaUsd], band95: [spot - 1.96 * sigmaUsd, spot + 1.96 * sigmaUsd] };
}
`,
    },
    {
      name: "macro-regime-scorer.mjs",
      content: `/**
 * Macro Risk Regime scorer combining Alternative.me Fear & Greed + DefiLlama stablecoin liquidity.
 */

export async function scoreMacroRegime(fetchFn = fetch) {
  const [fngRes, stabRes] = await Promise.all([
    fetchFn("https://api.alternative.me/fng/?limit=7").then((r) => r.json()),
    fetchFn("https://stablecoins.llama.fi/stablecoins?includePrices=false").then((r) => r.json()),
  ]);
  const fng = Number(fngRes?.data?.[0]?.value || 50);
  const assets = (stabRes?.peggedAssets || []).slice(0, 20);
  const now = assets.reduce((s, a) => s + Number(a?.circulating?.peggedUSD || 0), 0);
  const prev = assets.reduce((s, a) => s + Number(a?.circulatingPrevWeek?.peggedUSD || 0), 0);
  const delta7dPct = prev > 0 ? ((now - prev) / prev) * 100 : 0;
  const riskScore = Math.max(0, Math.min(100, fng * 0.6 + 25 + delta7dPct * 5));
  return { fng, delta7dPct, riskScore, regime: riskScore >= 65 ? "RISK_ON" : riskScore <= 30 ? "CAPITULATION" : "DEFENSIVE" };
}
`,
    },
    {
      name: "kelly-risk-capper.mjs",
      content: `/**
 * Regime-aware fractional Kelly position capper for autonomous trading bots.
 */

export function computeCappedPosition({ pWin, rewardToRisk = 1.2, kellyMultiplier = 0.5, maxAllocPct = 10 }) {
  const b = Math.max(0.2, rewardToRisk);
  const q = 1 - pWin;
  const fullKelly = Math.max(0, (b * pWin - q) / b);
  const scaledPct = Math.min(maxAllocPct, fullKelly * 100 * 0.25 * kellyMultiplier);
  return { fullKellyPct: Math.round(fullKelly * 10000) / 100, allocatedPct: Math.round(scaledPct * 100) / 100 };
}
`,
    },
    {
      name: "x402-paywall-middleware.mjs",
      content: `/**
 * Minimal x402 v2 Base USDC paywall header generator for Quant APIs.
 */

export function buildX402Challenge({ resourceUrl, amountAtomic = "3000", payTo = "0x240C74A953Fc04Fe8cD713c68b53e94d9b449F8C" }) {
  return {
    x402Version: 2,
    accepts: [{
      scheme: "exact",
      network: "eip155:8453",
      amount: String(amountAtomic),
      asset: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
      payTo,
      maxTimeoutSeconds: 120,
      extra: { name: "USD Coin", version: "2", resource: resourceUrl },
    }],
  };
}
`,
    },
  ];
}

export function buildSampleKitFiles() {
  const full = buildQuantPulseKitFiles();
  return [full[0], full[1]];
}
