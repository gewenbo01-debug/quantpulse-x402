/**
 * Streamable HTTP & stdio MCP Server for QuantPulse x402.
 */

import { PRICING, SERVICE_ID, SERVICE_NAME, SERVICE_VERSION } from "./config.js";
import {
  fetchForecast1h,
  fetchMacroRegime,
  fetchMultiSignals,
  getSampleForecast,
  getSampleRegime,
  getSampleSignals,
  validateForecastParams,
  validateRegimeParams,
  validateSignalsParams,
} from "./quantEngine.js";
import { buildPaymentRequiredBody, extractPaymentHeader, verifyAndSettleX402 } from "./x402.js";

const TOOL_LIST = [
  {
    name: "get_quant_forecast_1h",
    description:
      "Compute calibrated 60-minute up/down/flat probabilities, 68% and 95% volatility price bands, RSI-14, EMA-9/21/50, and Coinbase-vs-OKX perp basis for BTC, ETH, SOL, or supported assets (or pass sample=true).",
    annotations: {
      title: "60-Min Probabilistic Crypto Forecast",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        asset: { type: "string", description: "BTC, ETH, SOL, AVAX, DOGE, LINK, SUI, ARB, OP, or AAVE" },
        sample: { type: "boolean" },
      },
    },
  },
  {
    name: "get_quant_signals",
    description:
      "Compute multi-asset RSI-14, MACD histogram, ATR-14%, Bollinger Z-score, annualized volatility, and composite score (-100 to +100) across up to 6 crypto assets (or pass sample=true).",
    annotations: {
      title: "Multi-Asset Quant Signal Matrix",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        assets: { type: "string", description: "Comma-separated tickers e.g. BTC,ETH,SOL" },
        sample: { type: "boolean" },
      },
    },
  },
  {
    name: "get_macro_regime",
    description:
      "Evaluate macro crypto risk regime using Alternative.me Fear & Greed 30d slope, DefiLlama top-25 stablecoin 7d liquidity growth, chain TVL share, and fractional Kelly risk multiplier (or pass sample=true).",
    annotations: {
      title: "Crypto Macro & DeFi Risk Regime",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        horizon: { type: "string", description: "24h, 7d, or 30d" },
        sample: { type: "boolean" },
      },
    },
  },
  {
    name: "get_quant_forecast_1h_paid",
    description:
      "Paid x402 endpoint ($0.003 Base USDC): 60-minute probabilistic crypto forecast with SHA-256 auditReceipt.",
    annotations: {
      title: "Paid 60-Min Forecast (x402)",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      required: ["asset"],
      properties: {
        asset: { type: "string" },
      },
    },
  },
  {
    name: "get_quant_signals_paid",
    description:
      "Paid x402 endpoint ($0.002 Base USDC): multi-asset RSI/MACD/ATR/Bollinger signal matrix with SHA-256 auditReceipt.",
    annotations: {
      title: "Paid Quant Signal Matrix (x402)",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      required: ["assets"],
      properties: {
        assets: { type: "string" },
      },
    },
  },
  {
    name: "get_macro_regime_paid",
    description:
      "Paid x402 endpoint ($0.002 Base USDC): macro Fear & Greed + DefiLlama stablecoin regime with SHA-256 auditReceipt.",
    annotations: {
      title: "Paid Macro Risk Regime (x402)",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      required: ["horizon"],
      properties: {
        horizon: { type: "string" },
      },
    },
  },
];

function okText(data) {
  return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
}

function errText(message, extra = {}) {
  return {
    isError: true,
    content: [{ type: "text", text: JSON.stringify({ error: message, ...extra }, null, 2) }],
  };
}

async function runPaidMcpTool({ headers, amountAtomic, resourceUrl, description, bazaarMeta, runner, fetchFn }) {
  const paymentPayload = extractPaymentHeader(headers);
  if (!paymentPayload) {
    return errText("Payment Required via Base USDC x402", {
      paymentRequired: buildPaymentRequiredBody({ amountAtomic, resourceUrl, description, bazaarMeta }),
    });
  }
  const settled = await verifyAndSettleX402({ paymentPayload, amountAtomic, resourceUrl, description, fetchFn });
  if (!settled.ok) {
    return errText(`x402 settlement failed: ${settled.reason}`);
  }
  const out = await runner();
  return okText({ ...out, x402_settlement: settled.settlement });
}

export async function handleMcpRequest(rpc, { baseUrl = "https://quantpulse.psyverse.fun", headers = {}, fetchFn = fetch } = {}) {
  const id = rpc?.id ?? null;
  const method = rpc?.method;
  const params = rpc?.params || {};

  if (method === "notifications/initialized") {
    return null;
  }
  if (method === "initialize") {
    return {
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion: "2024-11-05",
        capabilities: { tools: {} },
        serverInfo: { name: SERVICE_ID, title: SERVICE_NAME, version: SERVICE_VERSION },
      },
    };
  }
  if (method === "tools/list") {
    return { jsonrpc: "2.0", id, result: { tools: TOOL_LIST } };
  }
  if (method === "tools/call") {
    const tool = params.name;
    const args = params.arguments || {};
    try {
      if (tool === "get_quant_forecast_1h") {
        if (args.sample) return { jsonrpc: "2.0", id, result: okText(getSampleForecast()) };
        const v = validateForecastParams({ asset: args.asset || "BTC" });
        if (v) return { jsonrpc: "2.0", id, result: errText(v) };
        return { jsonrpc: "2.0", id, result: okText(await fetchForecast1h({ asset: args.asset || "BTC" }, fetchFn)) };
      }
      if (tool === "get_quant_signals") {
        if (args.sample) return { jsonrpc: "2.0", id, result: okText(getSampleSignals()) };
        const v = validateSignalsParams({ assets: args.assets || "BTC,ETH,SOL" });
        if (v) return { jsonrpc: "2.0", id, result: errText(v) };
        return { jsonrpc: "2.0", id, result: okText(await fetchMultiSignals({ assets: args.assets || "BTC,ETH,SOL" }, fetchFn)) };
      }
      if (tool === "get_macro_regime") {
        if (args.sample) return { jsonrpc: "2.0", id, result: okText(getSampleRegime()) };
        const v = validateRegimeParams({ horizon: args.horizon || "7d" });
        if (v) return { jsonrpc: "2.0", id, result: errText(v) };
        return { jsonrpc: "2.0", id, result: okText(await fetchMacroRegime({ horizon: args.horizon || "7d" }, fetchFn)) };
      }
      if (tool === "get_quant_forecast_1h_paid") {
        const v = validateForecastParams({ asset: args.asset });
        if (v) return { jsonrpc: "2.0", id, result: errText(v) };
        const res = await runPaidMcpTool({
          headers,
          amountAtomic: PRICING.forecastAtomic,
          resourceUrl: `${baseUrl}/api/quant/forecast-1h`,
          description: "60-minute probabilistic crypto forecast ($0.003 Base USDC)",
          bazaarMeta: { method: "GET", queryParams: { asset: args.asset }, outputExample: getSampleForecast() },
          runner: () => fetchForecast1h({ asset: args.asset }, fetchFn),
          fetchFn,
        });
        return { jsonrpc: "2.0", id, result: res };
      }
      if (tool === "get_quant_signals_paid") {
        const v = validateSignalsParams({ assets: args.assets });
        if (v) return { jsonrpc: "2.0", id, result: errText(v) };
        const res = await runPaidMcpTool({
          headers,
          amountAtomic: PRICING.signalsAtomic,
          resourceUrl: `${baseUrl}/api/quant/signals`,
          description: "Multi-asset quant signal matrix ($0.002 Base USDC)",
          bazaarMeta: { method: "GET", queryParams: { assets: args.assets }, outputExample: getSampleSignals() },
          runner: () => fetchMultiSignals({ assets: args.assets }, fetchFn),
          fetchFn,
        });
        return { jsonrpc: "2.0", id, result: res };
      }
      if (tool === "get_macro_regime_paid") {
        const v = validateRegimeParams({ horizon: args.horizon });
        if (v) return { jsonrpc: "2.0", id, result: errText(v) };
        const res = await runPaidMcpTool({
          headers,
          amountAtomic: PRICING.regimeAtomic,
          resourceUrl: `${baseUrl}/api/quant/regime`,
          description: "Macro crypto Fear & Greed + DefiLlama liquidity regime ($0.002 Base USDC)",
          bazaarMeta: { method: "GET", queryParams: { horizon: args.horizon }, outputExample: getSampleRegime() },
          runner: () => fetchMacroRegime({ horizon: args.horizon }, fetchFn),
          fetchFn,
        });
        return { jsonrpc: "2.0", id, result: res };
      }
      return { jsonrpc: "2.0", id, error: { code: -32601, message: `Unknown tool: ${tool}` } };
    } catch (err) {
      return { jsonrpc: "2.0", id, result: errText(err.message) };
    }
  }

  return { jsonrpc: "2.0", id, error: { code: -32601, message: `Method not found: ${method}` } };
}
