/**
 * Discovery descriptors for QuantPulse x402: /.well-known/x402.json, /.well-known/mcp.json, /openapi.json, /llms.txt
 */

import {
  BASE_USDC_ADDRESS,
  CANONICAL_URL,
  GITHUB_REPO_URL,
  HUB_URL,
  PAYMENT_PORTAL,
  PAY_TO_ADDRESS,
  PRICING,
  SERVICE_ID,
  SERVICE_NAME,
  SERVICE_VERSION,
} from "./config.js";
import { getSampleForecast, getSampleRegime, getSampleSignals } from "./quantEngine.js";

function buildAccept(amountAtomic, description, resourceUrl) {
  return [
    {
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
    },
  ];
}

export function buildX402Catalog(baseUrl = CANONICAL_URL) {
  const endpoints = [
    {
      method: "GET",
      url: `${baseUrl}/api/quant/forecast-1h`,
      pricing: "$0.003 USDC (Base)",
      description:
        "BTC/ETH/SOL 60-minute probabilistic directional forecast, 68%/95% volatility bands, RSI/EMA/MACD & Coinbase-OKX perp basis",
      accepts: buildAccept(
        PRICING.forecastAtomic,
        "60-minute probabilistic crypto forecast & volatility bands ($0.003 Base USDC)",
        `${baseUrl}/api/quant/forecast-1h`
      ),
    },
    {
      method: "GET",
      url: `${baseUrl}/api/quant/signals`,
      pricing: "$0.002 USDC (Base)",
      description:
        "Multi-asset RSI-14, MACD, ATR-14%, Bollinger Z-score, annualized vol & composite score matrix (up to 6 assets)",
      accepts: buildAccept(
        PRICING.signalsAtomic,
        "Multi-asset RSI/EMA/ATR/Bollinger quantitative signal matrix ($0.002 Base USDC)",
        `${baseUrl}/api/quant/signals`
      ),
    },
    {
      method: "GET",
      url: `${baseUrl}/api/quant/regime`,
      pricing: "$0.002 USDC (Base)",
      description:
        "Macro Crypto & DeFi Risk Regime (Alternative.me Fear & Greed slope, DefiLlama stablecoin 7d growth, top chain TVL & Kelly multiplier)",
      accepts: buildAccept(
        PRICING.regimeAtomic,
        "Macro crypto Fear & Greed + stablecoin liquidity regime oracle ($0.002 Base USDC)",
        `${baseUrl}/api/quant/regime`
      ),
    },
  ];

  return {
    version: "x402/2",
    x402Version: 2,
    service: `${SERVICE_NAME} — BTC/ETH/SOL 60-Min Probabilistic Forecast, Quant Signals & Macro Regime Oracle`,
    payTo: PAY_TO_ADDRESS,
    network: "eip155:8453",
    sampleUrl: `${baseUrl}/api/sample/forecast-1h`,
    resources: [
      `${baseUrl}/api/quant/forecast-1h`,
      `${baseUrl}/api/quant/signals`,
      `${baseUrl}/api/quant/regime`,
    ],
    accepts: endpoints[0].accepts,
    provider: {
      name: SERVICE_NAME,
      description:
        "Zero-API-key BTC/ETH/SOL 60-minute probabilistic forecast, RSI/EMA/ATR signal matrix, and Fear & Greed + DefiLlama macro regime via Base USDC x402 or MCP.",
      ens: "gewenbo.eth",
      wallet: PAY_TO_ADDRESS,
      url: baseUrl,
      github: GITHUB_REPO_URL,
      paymentPortal: PAYMENT_PORTAL,
      bundleHub: HUB_URL,
    },
    mcp: {
      transport: "streamable-http",
      url: `${baseUrl}/mcp`,
      tools: [
        "get_quant_forecast_1h",
        "get_quant_signals",
        "get_macro_regime",
        "get_quant_forecast_1h_paid",
        "get_quant_signals_paid",
        "get_macro_regime_paid",
      ],
    },
    endpoints,
  };
}

export function buildMcpManifest(baseUrl = CANONICAL_URL) {
  return {
    name: SERVICE_NAME,
    version: SERVICE_VERSION,
    description:
      "Zero-API-key BTC/ETH/SOL 60-minute probabilistic forecast, multi-asset RSI/EMA/ATR quant signals, and DeFi macro risk regime oracle.",
    transport: "streamable-http",
    endpoint: `${baseUrl}/mcp`,
    registryName: `io.github.gewenbo01-debug/${SERVICE_ID}`,
    homepage: baseUrl,
    repository: GITHUB_REPO_URL,
  };
}

export function buildOpenApiSpec(baseUrl = CANONICAL_URL) {
  return {
    openapi: "3.1.0",
    info: {
      title: `${SERVICE_NAME} API`,
      version: SERVICE_VERSION,
      description:
        "Zero-API-key BTC/ETH/SOL 60-minute probabilistic forecast, multi-asset RSI-14/EMA/MACD/ATR quant signals, and Fear & Greed + DefiLlama macro regime oracle via Base USDC x402 or MCP.",
      "x-guidance":
        "Use FREE /api/sample/forecast-1h, /api/sample/signals, and /api/sample/regime to preview schemas. Use PAID /api/quant/forecast-1h ($0.003), /api/quant/signals ($0.002), or /api/quant/regime ($0.002) via Base USDC x402.",
      contact: { name: "Gewenbo", url: PAYMENT_PORTAL },
    },
    servers: [{ url: baseUrl }],
    paths: {
      "/api/health": {
        get: {
          operationId: "healthCheck",
          summary: "Service health & payment config",
          security: [],
          responses: { "200": { description: "Healthy service status" } },
        },
      },
      "/api/sample/forecast-1h": {
        get: {
          operationId: "sampleForecast1h",
          summary: "Free 60-minute probabilistic forecast sample",
          security: [],
          responses: {
            "200": {
              description: "Sample 1h forecast",
              content: { "application/json": { example: getSampleForecast() } },
            },
          },
        },
      },
      "/api/sample/signals": {
        get: {
          operationId: "sampleQuantSignals",
          summary: "Free multi-asset technical signal matrix sample",
          security: [],
          responses: {
            "200": {
              description: "Sample quant signals",
              content: { "application/json": { example: getSampleSignals() } },
            },
          },
        },
      },
      "/api/sample/regime": {
        get: {
          operationId: "sampleMacroRegime",
          summary: "Free macro crypto & DeFi regime sample",
          security: [],
          responses: {
            "200": {
              description: "Sample macro regime",
              content: { "application/json": { example: getSampleRegime() } },
            },
          },
        },
      },
      "/api/quant/forecast-1h": {
        get: {
          operationId: "getForecast1hX402",
          summary: "60-minute probabilistic directional forecast & volatility bands ($0.003 Base USDC)",
          "x-payment-info": {
            protocols: [{ x402: { network: "eip155:8453", asset: "USDC" } }],
            price: { mode: "fixed", amount: "0.003", currency: "USD" },
          },
          parameters: [
            { name: "asset", in: "query", required: true, schema: { type: "string", default: "BTC" } },
          ],
          responses: {
            "200": {
              description: "Calibrated 60-minute forecast with 68%/95% volatility bands & SHA-256 receipt",
              content: { "application/json": { example: getSampleForecast() } },
            },
            "402": { description: "Payment Required (Base USDC x402)" },
          },
        },
        post: {
          operationId: "postForecast1hX402",
          summary: "60-minute probabilistic directional forecast via POST ($0.003 Base USDC)",
          "x-payment-info": {
            protocols: [{ x402: { network: "eip155:8453", asset: "USDC" } }],
            price: { mode: "fixed", amount: "0.003", currency: "USD" },
          },
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["asset"],
                  properties: {
                    asset: { type: "string", default: "BTC" },
                  },
                },
              },
            },
          },
          responses: {
            "200": {
              description: "Calibrated 60-minute forecast",
              content: { "application/json": { example: getSampleForecast() } },
            },
            "402": { description: "Payment Required (Base USDC x402)" },
          },
        },
      },
      "/api/quant/signals": {
        get: {
          operationId: "getQuantSignalsX402",
          summary: "Multi-asset RSI-14/MACD/ATR/Bollinger quant signal matrix ($0.002 Base USDC)",
          "x-payment-info": {
            protocols: [{ x402: { network: "eip155:8453", asset: "USDC" } }],
            price: { mode: "fixed", amount: "0.002", currency: "USD" },
          },
          parameters: [
            { name: "assets", in: "query", required: true, schema: { type: "string", default: "BTC,ETH,SOL" } },
          ],
          responses: {
            "200": {
              description: "Multi-asset quant signals",
              content: { "application/json": { example: getSampleSignals() } },
            },
            "402": { description: "Payment Required (Base USDC x402)" },
          },
        },
        post: {
          operationId: "postQuantSignalsX402",
          summary: "Multi-asset quant signal matrix via POST ($0.002 Base USDC)",
          "x-payment-info": {
            protocols: [{ x402: { network: "eip155:8453", asset: "USDC" } }],
            price: { mode: "fixed", amount: "0.002", currency: "USD" },
          },
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["assets"],
                  properties: {
                    assets: { type: "string", default: "BTC,ETH,SOL" },
                  },
                },
              },
            },
          },
          responses: {
            "200": {
              description: "Multi-asset quant signals",
              content: { "application/json": { example: getSampleSignals() } },
            },
            "402": { description: "Payment Required (Base USDC x402)" },
          },
        },
      },
      "/api/quant/regime": {
        get: {
          operationId: "getMacroRegimeX402",
          summary: "Crypto Fear & Greed + DefiLlama stablecoin liquidity regime ($0.002 Base USDC)",
          "x-payment-info": {
            protocols: [{ x402: { network: "eip155:8453", asset: "USDC" } }],
            price: { mode: "fixed", amount: "0.002", currency: "USD" },
          },
          parameters: [
            { name: "horizon", in: "query", required: true, schema: { type: "string", default: "7d" } },
          ],
          responses: {
            "200": {
              description: "Macro risk regime & Kelly multiplier",
              content: { "application/json": { example: getSampleRegime() } },
            },
            "402": { description: "Payment Required (Base USDC x402)" },
          },
        },
        post: {
          operationId: "postMacroRegimeX402",
          summary: "Crypto Fear & Greed + DefiLlama stablecoin liquidity regime via POST ($0.002 Base USDC)",
          "x-payment-info": {
            protocols: [{ x402: { network: "eip155:8453", asset: "USDC" } }],
            price: { mode: "fixed", amount: "0.002", currency: "USD" },
          },
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["horizon"],
                  properties: {
                    horizon: { type: "string", default: "7d" },
                  },
                },
              },
            },
          },
          responses: {
            "200": {
              description: "Macro risk regime & Kelly multiplier",
              content: { "application/json": { example: getSampleRegime() } },
            },
            "402": { description: "Payment Required (Base USDC x402)" },
          },
        },
      },
      "/mcp": {
        post: {
          operationId: "mcpJsonRpc",
          summary: "Streamable HTTP MCP server endpoint (6 read-only quant & forecast tools)",
          security: [],
          responses: { "200": { description: "JSON-RPC 2.0 MCP response" } },
        },
      },
    },
  };
}

export function buildLlmsTxt(baseUrl = CANONICAL_URL) {
  return `# ${SERVICE_NAME}
> Zero-API-key BTC/ETH/SOL 60-minute probabilistic forecast, multi-asset RSI/EMA/ATR quant signals, and DeFi macro risk regime oracle via Base USDC x402 and MCP.

## Free Previews
- ${baseUrl}/api/health
- ${baseUrl}/api/sample/forecast-1h
- ${baseUrl}/api/sample/signals
- ${baseUrl}/api/sample/regime
- ${baseUrl}/api/kit-manifest

## Paid x402 Endpoints (Base Mainnet USDC -> ${PAY_TO_ADDRESS})
- GET/POST ${baseUrl}/api/quant/forecast-1h ($0.003 USDC) — 60-minute BTC/ETH/SOL probability, 68%/95% bands, RSI/EMA/MACD, Coinbase-OKX perp basis
- GET/POST ${baseUrl}/api/quant/signals ($0.002 USDC) — Multi-asset RSI-14, MACD, ATR-14%, Bollinger Z-score, annualized vol matrix
- GET/POST ${baseUrl}/api/quant/regime ($0.002 USDC) — Fear & Greed slope, DefiLlama stablecoin 7d delta, chain TVL & Kelly multiplier

## Discovery & MCP
- OpenAPI: ${baseUrl}/openapi.json
- x402 Discovery: ${baseUrl}/.well-known/x402.json
- MCP Manifest: ${baseUrl}/.well-known/mcp.json
- Streamable HTTP MCP: ${baseUrl}/mcp
- Local stdio MCP: npx -y github:gewenbo01-debug/quantpulse-x402 --stdio
`;
}
