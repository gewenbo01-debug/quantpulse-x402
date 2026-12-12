/**
 * Zero-API-key Quantitative Crypto Forecast, Technical Signal & Macro Regime Engine.
 * Sources: Coinbase Exchange, OKX Swap, Kraken OHLC, Alternative.me Fear & Greed, DefiLlama, CoinGecko Global.
 */

import crypto from "node:crypto";
import { SUPPORTED_ASSETS } from "./config.js";

function round(val, digits = 4) {
  if (!Number.isFinite(val)) return 0;
  const f = 10 ** digits;
  return Math.round(val * f) / f;
}

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

export function normalizeAsset(raw = "BTC") {
  const sym = String(raw || "BTC").trim().toUpperCase().replace(/-?USD(T|C)?$/, "");
  return SUPPORTED_ASSETS[sym] ? sym : null;
}

export function validateForecastParams({ asset = "BTC" } = {}) {
  const norm = normalizeAsset(asset);
  if (!norm) {
    return `Unsupported asset '${asset}'. Supported: ${Object.keys(SUPPORTED_ASSETS).join(", ")}`;
  }
  return null;
}

export function validateSignalsParams({ assets = "BTC,ETH,SOL" } = {}) {
  const list = parseAssetList(assets);
  if (list.length === 0) {
    return `No valid assets supplied. Supported: ${Object.keys(SUPPORTED_ASSETS).join(", ")}`;
  }
  if (list.length > 6) {
    return "Maximum 6 assets per /api/quant/signals request";
  }
  return null;
}

export function validateRegimeParams({ horizon = "7d" } = {}) {
  const h = String(horizon || "7d").trim().toLowerCase();
  if (!["24h", "7d", "30d"].includes(h)) {
    return "Unsupported horizon. Allowed: 24h, 7d, 30d";
  }
  return null;
}

export function parseAssetList(raw = "BTC,ETH,SOL") {
  if (Array.isArray(raw)) raw = raw.join(",");
  const tokens = String(raw || "BTC,ETH,SOL")
    .split(/[,\s]+/)
    .map((s) => normalizeAsset(s))
    .filter(Boolean);
  return [...new Set(tokens)];
}

export function computeEMA(values, period) {
  if (!Array.isArray(values) || values.length === 0) return [];
  const k = 2 / (period + 1);
  const out = [values[0]];
  for (let i = 1; i < values.length; i++) {
    out.push(values[i] * k + out[i - 1] * (1 - k));
  }
  return out;
}

export function computeRSI(closes, period = 14) {
  if (!Array.isArray(closes) || closes.length < period + 1) return 50;
  let gains = 0;
  let losses = 0;
  for (let i = 1; i <= period; i++) {
    const diff = closes[i] - closes[i - 1];
    if (diff >= 0) gains += diff;
    else losses -= diff;
  }
  let avgGain = gains / period;
  let avgLoss = losses / period;
  for (let i = period + 1; i < closes.length; i++) {
    const diff = closes[i] - closes[i - 1];
    const g = diff > 0 ? diff : 0;
    const l = diff < 0 ? -diff : 0;
    avgGain = (avgGain * (period - 1) + g) / period;
    avgLoss = (avgLoss * (period - 1) + l) / period;
  }
  if (avgLoss === 0) return avgGain === 0 ? 50 : 100;
  const rs = avgGain / avgLoss;
  return round(100 - 100 / (1 + rs), 2);
}

export function computeMACD(closes) {
  if (!Array.isArray(closes) || closes.length < 26) {
    return { macdLine: 0, signalLine: 0, histogram: 0 };
  }
  const ema12 = computeEMA(closes, 12);
  const ema26 = computeEMA(closes, 26);
  const macdSeries = ema12.map((v, i) => v - ema26[i]);
  const signalSeries = computeEMA(macdSeries, 9);
  const last = macdSeries.length - 1;
  return {
    macdLine: round(macdSeries[last], 4),
    signalLine: round(signalSeries[last], 4),
    histogram: round(macdSeries[last] - signalSeries[last], 4),
  };
}

export function computeATR(candles, period = 14) {
  if (!Array.isArray(candles) || candles.length < 2) return 0;
  const trs = [];
  for (let i = 1; i < candles.length; i++) {
    const cur = candles[i];
    const prevClose = candles[i - 1].close;
    const tr = Math.max(
      cur.high - cur.low,
      Math.abs(cur.high - prevClose),
      Math.abs(cur.low - prevClose)
    );
    trs.push(tr);
  }
  const slice = trs.slice(-period);
  const avg = slice.reduce((a, b) => a + b, 0) / Math.max(1, slice.length);
  return round(avg, 4);
}

export function computeBollinger(closes, period = 20, mult = 2) {
  const slice = closes.slice(-period);
  if (slice.length === 0) return { mean: 0, upper: 0, lower: 0, zScore: 0, bandwidthPct: 0 };
  const mean = slice.reduce((a, b) => a + b, 0) / slice.length;
  const variance = slice.reduce((a, b) => a + (b - mean) ** 2, 0) / slice.length;
  const std = Math.sqrt(variance);
  const upper = mean + mult * std;
  const lower = mean - mult * std;
  const last = slice[slice.length - 1];
  const zScore = std > 0 ? (last - mean) / std : 0;
  const bandwidthPct = mean > 0 ? ((upper - lower) / mean) * 100 : 0;
  return {
    mean: round(mean, 4),
    upper: round(upper, 4),
    lower: round(lower, 4),
    zScore: round(zScore, 3),
    bandwidthPct: round(bandwidthPct, 3),
  };
}

export function computeRealizedVol(closes, barsPerYear = 8760) {
  if (!Array.isArray(closes) || closes.length < 4) {
    return { hourlySigma: 0.005, annualizedVolPct: 46.8 };
  }
  const rets = [];
  for (let i = 1; i < closes.length; i++) {
    if (closes[i - 1] > 0 && closes[i] > 0) {
      rets.push(Math.log(closes[i] / closes[i - 1]));
    }
  }
  const recent = rets.slice(-24);
  const mean = recent.reduce((a, b) => a + b, 0) / Math.max(1, recent.length);
  const variance =
    recent.reduce((a, b) => a + (b - mean) ** 2, 0) / Math.max(1, recent.length - 1);
  const hourlySigma = Math.max(0.0008, Math.sqrt(variance));
  return {
    hourlySigma: round(hourlySigma, 6),
    annualizedVolPct: round(hourlySigma * Math.sqrt(barsPerYear) * 100, 2),
  };
}

export function computeSnapshotMetrics({
  asset,
  candles,
  perpPrice = null,
  fearGreedValue = null,
  source = "coinbase-exchange",
}) {
  const closes = candles.map((c) => c.close);
  const volumes = candles.map((c) => c.volume || 0);
  const lastCandle = candles[candles.length - 1];
  const spotPrice = lastCandle.close;

  const ema9Series = computeEMA(closes, 9);
  const ema21Series = computeEMA(closes, 21);
  const ema50Series = computeEMA(closes, 50);
  const ema9 = ema9Series[ema9Series.length - 1];
  const ema21 = ema21Series[ema21Series.length - 1];
  const ema50 = ema50Series[ema50Series.length - 1];

  const rsi14 = computeRSI(closes, 14);
  const macd = computeMACD(closes);
  const atr14 = computeATR(candles, 14);
  const atrPct = spotPrice > 0 ? round((atr14 / spotPrice) * 100, 3) : 0;
  const bollinger = computeBollinger(closes, 20, 2);
  const volStats = computeRealizedVol(closes, 8760);

  const prev6 = candles[Math.max(0, candles.length - 7)]?.close || spotPrice;
  const prev24 = candles[Math.max(0, candles.length - 25)]?.close || spotPrice;
  const ret6hPct = prev6 > 0 ? round(((spotPrice - prev6) / prev6) * 100, 3) : 0;
  const ret24hPct = prev24 > 0 ? round(((spotPrice - prev24) / prev24) * 100, 3) : 0;

  const recentVol3 = volumes.slice(-3).reduce((a, b) => a + b, 0) / 3;
  const avgVol24 = volumes.slice(-24).reduce((a, b) => a + b, 0) / Math.max(1, Math.min(24, volumes.length));
  const volumeSurgeRatio = avgVol24 > 0 ? round(recentVol3 / avgVol24, 2) : 1;

  const basisBps =
    Number.isFinite(perpPrice) && perpPrice > 0 && spotPrice > 0
      ? round(((perpPrice - spotPrice) / spotPrice) * 10000, 2)
      : 0;

  // Deterministic directional score (-100 to +100)
  let score = 0;
  if (ema9 > ema21) score += 18;
  else score -= 18;
  if (ema21 > ema50) score += 14;
  else score -= 14;

  if (macd.histogram > 0) score += 12;
  else if (macd.histogram < 0) score -= 12;

  if (rsi14 >= 55 && rsi14 <= 68) score += 14;
  else if (rsi14 > 74) score -= 16; // overbought pullback risk
  else if (rsi14 <= 32) score += 15; // oversold bounce asymmetry
  else if (rsi14 < 45) score -= 12;

  score += clamp(ret6hPct * 4.5, -18, 18);
  score += clamp(-bollinger.zScore * 6, -12, 12);

  if (basisBps > 25 && rsi14 > 68) score -= 10;
  else if (basisBps < -15 && rsi14 < 38) score += 8;

  if (fearGreedValue !== null) {
    if (fearGreedValue <= 20 && rsi14 < 45) score += 6;
    if (fearGreedValue >= 80 && rsi14 > 70) score -= 6;
  }

  score = round(clamp(score, -100, 100), 1);

  // Calibrate 1-hour up/down/flat probabilities
  const flatBase = clamp(0.18 - Math.abs(score) * 0.0006, 0.08, 0.22);
  const rawUp = 0.5 + (score / 100) * 0.24;
  const pUp = round(clamp(rawUp * (1 - flatBase), 0.16, 0.78), 3);
  const pDown = round(clamp((1 - rawUp) * (1 - flatBase), 0.16, 0.78), 3);
  const pFlat = round(Math.max(0.05, 1 - pUp - pDown), 3);

  const sigma1hUsd = round(spotPrice * volStats.hourlySigma, 4);
  const band68 = [round(spotPrice - sigma1hUsd, 2), round(spotPrice + sigma1hUsd, 2)];
  const band95 = [round(spotPrice - 1.96 * sigma1hUsd, 2), round(spotPrice + 1.96 * sigma1hUsd, 2)];

  const recent24 = candles.slice(-24);
  const support24h = round(Math.min(...recent24.map((c) => c.low)), 2);
  const resistance24h = round(Math.max(...recent24.map((c) => c.high)), 2);

  let regime = "RANGE_CHOP";
  if (score >= 30) regime = "BULL_MOMENTUM";
  else if (score <= -30) regime = "BEAR_PRESSURE";
  else if (rsi14 <= 34) regime = "MEAN_REVERT_UP";
  else if (rsi14 >= 72) regime = "MEAN_REVERT_DOWN";

  let signalVerdict = "NEUTRAL";
  if (score >= 45) signalVerdict = "STRONG_BUY";
  else if (score >= 18) signalVerdict = "BUY_BIAS";
  else if (score <= -45) signalVerdict = "STRONG_SELL";
  else if (score <= -18) signalVerdict = "SELL_BIAS";

  return {
    asset,
    source,
    spotPrice: round(spotPrice, 4),
    perpPrice: perpPrice ? round(perpPrice, 4) : null,
    basisBps,
    ret6hPct,
    ret24hPct,
    indicators: {
      ema9: round(ema9, 4),
      ema21: round(ema21, 4),
      ema50: round(ema50, 4),
      rsi14,
      macd,
      atr14,
      atrPct,
      bollinger,
      volumeSurgeRatio,
      hourlySigmaPct: round(volStats.hourlySigma * 100, 4),
      annualizedVolPct: volStats.annualizedVolPct,
    },
    forecast1h: {
      horizonMinutes: 60,
      pUp,
      pDown,
      pFlat,
      expectedDelta1hUsd: round((pUp - pDown) * sigma1hUsd * 0.55, 2),
      sigma1hUsd,
      band68,
      band95,
      support24h,
      resistance24h,
      compositeScore: score,
      regime,
      signalVerdict,
    },
  };
}

function buildAuditReceipt(payload) {
  return crypto
    .createHash("sha256")
    .update(JSON.stringify(payload))
    .digest("hex");
}

async function fetchJsonWithTimeout(url, fetchFn = fetch, timeoutMs = 4800) {
  const res = await fetchFn(url, {
    headers: { "User-Agent": "QuantPulse-x402/1.0", Accept: "application/json" },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} from ${url}`);
  return res.json();
}

export async function fetchHourlyCandles(asset, fetchFn = fetch) {
  const cfg = SUPPORTED_ASSETS[asset];
  if (!cfg) throw new Error(`Unsupported asset: ${asset}`);

  // Primary: Coinbase Exchange 1H Candles
  try {
    const rows = await fetchJsonWithTimeout(
      `https://api.exchange.coinbase.com/products/${cfg.coinbase}/candles?granularity=3600`,
      fetchFn
    );
    if (Array.isArray(rows) && rows.length >= 26) {
      const candles = rows
        .slice(0, 72)
        .map((r) => ({
          ts: Number(r[0]) * 1000,
          low: Number(r[1]),
          high: Number(r[2]),
          open: Number(r[3]),
          close: Number(r[4]),
          volume: Number(r[5]),
        }))
        .sort((a, b) => a.ts - b.ts);
      return { source: "coinbase-exchange", candles };
    }
  } catch {
    // fall through to OKX
  }

  // Fallback 1: OKX Public Candles
  try {
    const json = await fetchJsonWithTimeout(
      `https://www.okx.com/api/v5/market/candles?instId=${cfg.okx}&bar=1H&limit=72`,
      fetchFn
    );
    const rows = json?.data;
    if (Array.isArray(rows) && rows.length >= 26) {
      const candles = rows
        .map((r) => ({
          ts: Number(r[0]),
          open: Number(r[1]),
          high: Number(r[2]),
          low: Number(r[3]),
          close: Number(r[4]),
          volume: Number(r[5]),
        }))
        .sort((a, b) => a.ts - b.ts);
      return { source: "okx-swap", candles };
    }
  } catch {
    // fall through to Kraken
  }

  // Fallback 2: Kraken Public OHLC
  const krakenJson = await fetchJsonWithTimeout(
    `https://api.kraken.com/0/public/OHLC?pair=${cfg.kraken}&interval=60`,
    fetchFn
  );
  const resultObj = krakenJson?.result || {};
  const pairKey = Object.keys(resultObj).find((k) => k !== "last");
  const rows = pairKey ? resultObj[pairKey] : [];
  if (!Array.isArray(rows) || rows.length < 20) {
    throw new Error(`No exchange candles available for ${asset}`);
  }
  const candles = rows.slice(-72).map((r) => ({
    ts: Number(r[0]) * 1000,
    open: Number(r[1]),
    high: Number(r[2]),
    low: Number(r[3]),
    close: Number(r[4]),
    volume: Number(r[6]),
  }));
  return { source: "kraken-ohlc", candles };
}

async function fetchOkxPerpLast(asset, fetchFn = fetch) {
  const cfg = SUPPORTED_ASSETS[asset];
  if (!cfg) return null;
  try {
    const json = await fetchJsonWithTimeout(
      `https://www.okx.com/api/v5/market/candles?instId=${cfg.okx}&bar=1H&limit=1`,
      fetchFn,
      3200
    );
    const row = json?.data?.[0];
    return row ? Number(row[4]) : null;
  } catch {
    return null;
  }
}

async function fetchFearGreed(fetchFn = fetch) {
  try {
    const json = await fetchJsonWithTimeout("https://api.alternative.me/fng/?limit=30", fetchFn, 3800);
    const rows = Array.isArray(json?.data) ? json.data : [];
    const values = rows.map((r) => Number(r.value)).filter((n) => Number.isFinite(n));
    if (values.length === 0) return null;
    const avg7 = values.slice(0, 7).reduce((a, b) => a + b, 0) / Math.min(7, values.length);
    const avg30 = values.reduce((a, b) => a + b, 0) / values.length;
    return {
      current: values[0],
      classification: rows[0]?.value_classification || "Neutral",
      avg7d: round(avg7, 1),
      avg30d: round(avg30, 1),
      slope7d: round(values[0] - avg7, 1),
    };
  } catch {
    return null;
  }
}

export async function fetchForecast1h({ asset = "BTC" } = {}, fetchFn = fetch) {
  const norm = normalizeAsset(asset);
  if (!norm) throw new Error(validateForecastParams({ asset }));

  const [{ source, candles }, perpPrice, fearGreed] = await Promise.all([
    fetchHourlyCandles(norm, fetchFn),
    fetchOkxPerpLast(norm, fetchFn),
    fetchFearGreed(fetchFn),
  ]);

  const metrics = computeSnapshotMetrics({
    asset: norm,
    candles,
    perpPrice,
    fearGreedValue: fearGreed?.current ?? null,
    source,
  });

  const payload = {
    ok: true,
    engine: "QuantPulse-1H-Probabilistic-v1",
    generatedAt: new Date().toISOString(),
    ...metrics,
    fearGreed,
  };
  return { ...payload, auditReceipt: buildAuditReceipt(payload) };
}

export async function fetchMultiSignals({ assets = "BTC,ETH,SOL" } = {}, fetchFn = fetch) {
  const list = parseAssetList(assets);
  if (list.length === 0 || list.length > 6) {
    throw new Error(validateSignalsParams({ assets }));
  }

  const fearGreed = await fetchFearGreed(fetchFn);
  const results = await Promise.all(
    list.map(async (asset) => {
      const [{ source, candles }, perpPrice] = await Promise.all([
        fetchHourlyCandles(asset, fetchFn),
        fetchOkxPerpLast(asset, fetchFn),
      ]);
      const snap = computeSnapshotMetrics({
        asset,
        candles,
        perpPrice,
        fearGreedValue: fearGreed?.current ?? null,
        source,
      });
      return {
        asset: snap.asset,
        source: snap.source,
        spotPrice: snap.spotPrice,
        basisBps: snap.basisBps,
        ret6hPct: snap.ret6hPct,
        ret24hPct: snap.ret24hPct,
        rsi14: snap.indicators.rsi14,
        macdHistogram: snap.indicators.macd.histogram,
        atrPct: snap.indicators.atrPct,
        bollingerZScore: snap.indicators.bollinger.zScore,
        annualizedVolPct: snap.indicators.annualizedVolPct,
        compositeScore: snap.forecast1h.compositeScore,
        signalVerdict: snap.forecast1h.signalVerdict,
        pUp1h: snap.forecast1h.pUp,
      };
    })
  );

  const avgScore = round(
    results.reduce((a, r) => a + r.compositeScore, 0) / Math.max(1, results.length),
    1
  );
  const payload = {
    ok: true,
    engine: "QuantPulse-Signals-v1",
    generatedAt: new Date().toISOString(),
    count: results.length,
    basketAvgScore: avgScore,
    fearGreed,
    signals: results,
  };
  return { ...payload, auditReceipt: buildAuditReceipt(payload) };
}

export async function fetchMacroRegime({ horizon = "7d" } = {}, fetchFn = fetch) {
  const err = validateRegimeParams({ horizon });
  if (err) throw new Error(err);

  const [fearGreed, stableJson, chainsJson, globalJson] = await Promise.all([
    fetchFearGreed(fetchFn),
    fetchJsonWithTimeout("https://stablecoins.llama.fi/stablecoins?includePrices=false", fetchFn, 5000).catch(
      () => null
    ),
    fetchJsonWithTimeout("https://api.llama.fi/v2/chains", fetchFn, 4500).catch(() => null),
    fetchJsonWithTimeout("https://api.coingecko.com/api/v3/global", fetchFn, 4000).catch(() => null),
  ]);

  let stableTotalUsd = 0;
  let stablePrevWeekUsd = 0;
  if (Array.isArray(stableJson?.peggedAssets)) {
    for (const a of stableJson.peggedAssets.slice(0, 25)) {
      stableTotalUsd += Number(a?.circulating?.peggedUSD || 0);
      stablePrevWeekUsd += Number(a?.circulatingPrevWeek?.peggedUSD || a?.circulating?.peggedUSD || 0);
    }
  }
  const stableDelta7dPct =
    stablePrevWeekUsd > 0 ? round(((stableTotalUsd - stablePrevWeekUsd) / stablePrevWeekUsd) * 100, 3) : 0;

  let topChains = [];
  if (Array.isArray(chainsJson)) {
    topChains = chainsJson
      .filter((c) => Number(c.tvl) > 0)
      .sort((a, b) => Number(b.tvl) - Number(a.tvl))
      .slice(0, 6)
      .map((c) => ({ name: c.name, tvlUsd: Math.round(Number(c.tvl)) }));
  }

  const btcDominancePct = round(Number(globalJson?.data?.market_cap_percentage?.btc || 0), 2);
  const mcapChange24hPct = round(Number(globalJson?.data?.market_cap_change_percentage_24h_usd || 0), 2);

  const fgNow = fearGreed?.current ?? 50;
  const fgScore = clamp(fgNow, 0, 100) * 0.55;
  const stableScore = clamp(25 + stableDelta7dPct * 6, 0, 35);
  const mcapScore = clamp(5 + mcapChange24hPct * 1.2, 0, 10);
  const riskScore = round(clamp(fgScore + stableScore + mcapScore, 0, 100), 1);

  let macroRegime = "CAUTIOUS_ACCUMULATE";
  let kellyMultiplier = 0.65;
  if (riskScore >= 68) {
    macroRegime = "RISK_ON";
    kellyMultiplier = 1.0;
  } else if (riskScore <= 28) {
    macroRegime = "CAPITULATION";
    kellyMultiplier = 0.35;
  } else if (riskScore < 45) {
    macroRegime = "DEFENSIVE";
    kellyMultiplier = 0.5;
  }

  const payload = {
    ok: true,
    engine: "QuantPulse-MacroRegime-v1",
    horizon: String(horizon).toLowerCase(),
    generatedAt: new Date().toISOString(),
    macroRegime,
    riskScore,
    kellyMultiplier,
    fearGreed,
    stablecoins: {
      top25TotalUsd: Math.round(stableTotalUsd),
      delta7dPct: stableDelta7dPct,
    },
    market: {
      btcDominancePct,
      mcapChange24hPct,
    },
    topChains,
  };
  return { ...payload, auditReceipt: buildAuditReceipt(payload) };
}

export function getSampleForecast() {
  return {
    ok: true,
    sample: true,
    engine: "QuantPulse-1H-Probabilistic-v1",
    asset: "BTC",
    source: "coinbase-exchange",
    spotPrice: 47812.76,
    perpPrice: 47831.5,
    basisBps: 3.92,
    ret6hPct: 0.42,
    ret24hPct: 1.38,
    indicators: {
      ema9: 47784.2,
      ema21: 47692.15,
      ema50: 47488.9,
      rsi14: 58.4,
      macd: { macdLine: 72.14, signalLine: 58.9, histogram: 13.24 },
      atr14: 268.4,
      atrPct: 0.561,
      bollinger: { mean: 47640.5, upper: 48020.2, lower: 47260.8, zScore: 0.907, bandwidthPct: 1.594 },
      volumeSurgeRatio: 1.24,
      hourlySigmaPct: 0.495,
      annualizedVolPct: 46.33,
    },
    forecast1h: {
      horizonMinutes: 60,
      pUp: 0.542,
      pDown: 0.312,
      pFlat: 0.146,
      expectedDelta1hUsd: 29.93,
      sigma1hUsd: 236.67,
      band68: [47576.09, 48049.43],
      band95: [47348.88, 48276.64],
      support24h: 47120.0,
      resistance24h: 48150.0,
      compositeScore: 44.5,
      regime: "BULL_MOMENTUM",
      signalVerdict: "BUY_BIAS",
    },
    fearGreed: { current: 24, classification: "Extreme Fear", avg7d: 21.4, avg30d: 29.8, slope7d: 2.6 },
    auditReceipt: "sample-forecast-receipt-sha256",
  };
}

export function getSampleSignals() {
  return {
    ok: true,
    sample: true,
    engine: "QuantPulse-Signals-v1",
    count: 3,
    basketAvgScore: 31.8,
    fearGreed: { current: 24, classification: "Extreme Fear", avg7d: 21.4, avg30d: 29.8, slope7d: 2.6 },
    signals: [
      { asset: "BTC", source: "coinbase-exchange", spotPrice: 47812.76, basisBps: 3.92, ret6hPct: 0.42, ret24hPct: 1.38, rsi14: 58.4, macdHistogram: 13.24, atrPct: 0.561, bollingerZScore: 0.907, annualizedVolPct: 46.33, compositeScore: 44.5, signalVerdict: "BUY_BIAS", pUp1h: 0.542 },
      { asset: "ETH", source: "coinbase-exchange", spotPrice: 1462.8, basisBps: 2.41, ret6hPct: 0.35, ret24hPct: 1.12, rsi14: 54.1, macdHistogram: 1.85, atrPct: 0.712, bollingerZScore: 0.62, annualizedVolPct: 58.1, compositeScore: 29.4, signalVerdict: "BUY_BIAS", pUp1h: 0.501 },
      { asset: "SOL", source: "coinbase-exchange", spotPrice: 57.54, basisBps: -1.15, ret6hPct: 0.18, ret24hPct: 0.64, rsi14: 49.8, macdHistogram: 0.04, atrPct: 0.985, bollingerZScore: 0.21, annualizedVolPct: 74.2, compositeScore: 21.5, signalVerdict: "BUY_BIAS", pUp1h: 0.482 },
    ],
    auditReceipt: "sample-signals-receipt-sha256",
  };
}

export function getSampleRegime() {
  return {
    ok: true,
    sample: true,
    engine: "QuantPulse-MacroRegime-v1",
    horizon: "7d",
    macroRegime: "DEFENSIVE",
    riskScore: 41.2,
    kellyMultiplier: 0.5,
    fearGreed: { current: 24, classification: "Extreme Fear", avg7d: 21.4, avg30d: 29.8, slope7d: 2.6 },
    stablecoins: { top25TotalUsd: 214800000000, delta7dPct: 0.64 },
    market: { btcDominancePct: 56.4, mcapChange24hPct: 1.15 },
    topChains: [
      { name: "Ethereum", tvlUsd: 54200000000 },
      { name: "Solana", tvlUsd: 8900000000 },
      { name: "Base", tvlUsd: 3400000000 },
    ],
    auditReceipt: "sample-regime-receipt-sha256",
  };
}
