/**
 * Core configuration for QuantPulse x402.
 */

export const SERVICE_ID = "quantpulse-x402";
export const SERVICE_NAME = "QuantPulse x402";
export const SERVICE_VERSION = "1.0.0";
export const CANONICAL_URL = "https://quantpulse.psyverse.fun";
export const GITHUB_REPO_URL = "https://github.com/gewenbo01-debug/quantpulse-x402";
export const GLAMA_CONNECTOR_URL =
  "https://glama.ai/mcp/connectors/io.github.gewenbo01-debug/quantpulse-x402";
export const GLAMA_BADGE_URL =
  "https://glama.ai/mcp/connectors/io.github.gewenbo01-debug/quantpulse-x402/badges/score.svg";
export const HUB_URL = "https://sovereign-ai.psyverse.fun";

export const PAY_TO_ADDRESS = "0x240C74A953Fc04Fe8cD713c68b53e94d9b449F8C";
export const BASE_USDC_ADDRESS = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";
export const FACILITATOR_URL = process.env.X402_FACILITATOR_URL || "https://facilitator.payai.network";
export const PAYMENT_PORTAL = "https://psyverse.fun/payment";
export const PAYPAL_URL = "https://paypal.me/gewenbo888/19";

export const LICENSE_SIGNING_SECRET =
  process.env.QUANTPULSE_LICENSE_SECRET || "quantpulse-x402-signal-kit-secret-2026";

export const PRICING = {
  forecastAtomic: "3000", // $0.003 USDC on Base
  signalsAtomic: "2000", // $0.002 USDC on Base
  regimeAtomic: "2000", // $0.002 USDC on Base
  kitUsd: 19,
  kitAtomic: 19_000_000,
};

export const EVM_PAYMENT_CHAINS = {
  base: {
    name: "Base Mainnet",
    chainId: 8453,
    nativeSymbol: "ETH",
    rpcUrl: "https://mainnet.base.org",
    rpcUrls: ["https://mainnet.base.org", "https://base-rpc.publicnode.com", "https://1rpc.io/base"],
    tokens: {
      USDC: { address: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", decimals: 6 },
    },
    explorer: "https://basescan.org/tx/",
  },
  arbitrum: {
    name: "Arbitrum One",
    chainId: 42161,
    nativeSymbol: "ETH",
    rpcUrl: "https://arb1.arbitrum.io/rpc",
    rpcUrls: ["https://arb1.arbitrum.io/rpc", "https://arbitrum-one-rpc.publicnode.com", "https://1rpc.io/arb"],
    tokens: {
      USDC: { address: "0xaf88d065e77c8cC2239327C5EDb3A432268e5831", decimals: 6 },
      USDT: { address: "0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9", decimals: 6 },
    },
    explorer: "https://arbiscan.io/tx/",
  },
  optimism: {
    name: "Optimism",
    chainId: 10,
    nativeSymbol: "ETH",
    rpcUrl: "https://mainnet.optimism.io",
    rpcUrls: ["https://mainnet.optimism.io", "https://optimism-rpc.publicnode.com", "https://1rpc.io/op"],
    tokens: {
      USDC: { address: "0x0b2C639c533813f4Aa9D7837CAf62653d097Ff85", decimals: 6 },
      USDT: { address: "0x94b008aA00579c1307B0EF2c499aD98a8ce58e58", decimals: 6 },
    },
    explorer: "https://optimistic.etherscan.io/tx/",
  },
  polygon: {
    name: "Polygon PoS",
    chainId: 137,
    nativeSymbol: "POL",
    rpcUrl: "https://polygon-bor-rpc.publicnode.com",
    rpcUrls: ["https://polygon-bor-rpc.publicnode.com", "https://1rpc.io/matic", "https://polygon-rpc.com"],
    tokens: {
      USDC: { address: "0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359", decimals: 6 },
      USDT: { address: "0xc2132D05D31c914a87C6611C10748AEb04B58e8F", decimals: 6 },
    },
    explorer: "https://polygonscan.com/tx/",
  },
  ethereum: {
    name: "Ethereum Mainnet",
    chainId: 1,
    nativeSymbol: "ETH",
    rpcUrl: "https://ethereum-rpc.publicnode.com",
    rpcUrls: ["https://ethereum-rpc.publicnode.com", "https://1rpc.io/eth", "https://cloudflare-eth.com"],
    tokens: {
      USDC: { address: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48", decimals: 6 },
      USDT: { address: "0xdAC17F958D2ee523a2206206994597C13D831ec7", decimals: 6 },
    },
    explorer: "https://etherscan.io/tx/",
  },
};

export const SUPPORTED_ASSETS = {
  BTC: { coinbase: "BTC-USD", okx: "BTC-USD-SWAP", kraken: "XBTUSD", name: "Bitcoin" },
  ETH: { coinbase: "ETH-USD", okx: "ETH-USD-SWAP", kraken: "ETHUSD", name: "Ethereum" },
  SOL: { coinbase: "SOL-USD", okx: "SOL-USD-SWAP", kraken: "SOLUSD", name: "Solana" },
  AVAX: { coinbase: "AVAX-USD", okx: "AVAX-USD-SWAP", kraken: "AVAXUSD", name: "Avalanche" },
  DOGE: { coinbase: "DOGE-USD", okx: "DOGE-USD-SWAP", kraken: "DOGEUSD", name: "Dogecoin" },
  LINK: { coinbase: "LINK-USD", okx: "LINK-USD-SWAP", kraken: "LINKUSD", name: "Chainlink" },
  SUI: { coinbase: "SUI-USD", okx: "SUI-USD-SWAP", kraken: "SUIUSD", name: "Sui" },
  ARB: { coinbase: "ARB-USD", okx: "ARB-USD-SWAP", kraken: "ARBUSD", name: "Arbitrum" },
  OP: { coinbase: "OP-USD", okx: "OP-USD-SWAP", kraken: "OPUSD", name: "Optimism" },
  AAVE: { coinbase: "AAVE-USD", okx: "AAVE-USD-SWAP", kraken: "AAVEUSD", name: "Aave" },
};

export const QUANTPULSE_GUIDES = [
  {
    slug: "btc-60-minute-forecast-api",
    title: "BTC 60-Minute Probabilistic Forecast API Without Exchange Keys",
    description:
      "How trading agents compute calibrated 1-hour up/down probabilities and 68%/95% volatility bands from live Coinbase, OKX, and Kraken 1H OHLCV candles via x402.",
    q1: "How does QuantPulse calibrate 60-minute BTC/ETH/SOL direction probabilities?",
    a1: "QuantPulse combines EMA-9/21/50 alignment, RSI-14 momentum vs overextension, MACD histogram slope, 6h/24h drift, volume surge ratio, and Coinbase-vs-OKX perp basis bps against annualized hourly realized volatility.",
    q2: "What is the difference between band68 and band95?",
    a2: "band68 maps 1-sigma expected 1-hour price bounds using hourly realized volatility, while band95 maps 1.96-sigma tail risk bounds for stop-loss and limit-order placement.",
  },
  {
    slug: "zero-key-crypto-rsi-ema-mcp",
    title: "Zero-API-Key Crypto RSI-14, MACD, ATR & Bollinger MCP Server",
    description:
      "Replace $99/mo market-data plans with deterministic multi-asset RSI, MACD, ATR-14%, and support/resistance signals accessible over Streamable HTTP MCP or stdio.",
    q1: "Which assets are supported by /api/quant/signals?",
    a1: "BTC, ETH, SOL, AVAX, DOGE, LINK, SUI, ARB, OP, and AAVE with live Coinbase Exchange, OKX SWAP, and Kraken OHLCV failover.",
    q2: "Can Claude Desktop or Cursor call QuantPulse locally?",
    a2: "Yes. Run npx -y github:gewenbo01-debug/quantpulse-x402 --stdio for zero-config local MCP or connect directly to https://quantpulse.psyverse.fun/mcp.",
  },
  {
    slug: "coinbase-okx-perp-basis-signal",
    title: "Coinbase Spot vs OKX Perp Basis Spread for Automated Bots",
    description:
      "Use real-time spot-vs-perp basis in basis points to detect crowded leverage, squeeze risk, and mean-reversion regimes before entering hourly positions.",
    q1: "Why track Coinbase spot against OKX perpetual swap prices?",
    a1: "When perp swap trades at a steep positive basis (>15 bps) while RSI-14 is above 70, long leverage is crowded; negative basis during fear regimes signals short-squeeze asymmetry.",
    q2: "Does QuantPulse require an exchange API key or account?",
    a2: "No. All public orderbook candle endpoints are queried anonymously without credentials and paid per-call via Base USDC x402.",
  },
  {
    slug: "crypto-fear-greed-macro-regime-api",
    title: "Crypto Fear & Greed + DefiLlama Stablecoin Liquidity Regime API",
    description:
      "Score macro crypto risk-on vs defensive regimes using 30-day Fear & Greed slope, DefiLlama stablecoin supply deltas, BTC dominance, and L1/L2 TVL rotation.",
    q1: "What signals go into the /api/quant/regime score?",
    a1: "It blends Alternative.me Fear & Greed (spot, 7d avg, 30d avg), DefiLlama global stablecoin float, top chain TVL shares (Ethereum, Solana, Base, Arbitrum), and CoinGecko BTC dominance.",
    q2: "How should an autonomous trading agent use kellyMultiplier?",
    a2: "kellyMultiplier scales base position sizing from 0.35x in CAPITULATION/DEFENSIVE stress regimes up to 1.0x in confirmed RISK_ON expansion.",
  },
  {
    slug: "x402-quant-trading-bot-payments",
    title: "Pay-Per-Signal x402 Quant Data vs $149/mo Subscriptions",
    description:
      "Cut quant bot data overhead by 95% with HTTP 402 Base USDC micropayments ($0.002-$0.003/call) and deterministic SHA-256 audit receipts.",
    q1: "How much does each QuantPulse x402 call cost?",
    a1: "/api/quant/forecast-1h is $0.003 Base USDC, while /api/quant/signals and /api/quant/regime are $0.002 Base USDC—roughly 70% cheaper than legacy flat subscriptions at normal bot volumes.",
    q2: "Can teams self-host the indicators and failover adapters?",
    a2: "Yes. The $19 QuantPulse Signal Kit ZIP ships 7 production ESM modules unlockable with Base, Arbitrum, Optimism, Polygon, or Ethereum USDC/USDT.",
  },
];
