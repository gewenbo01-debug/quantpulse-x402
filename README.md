# QuantPulse x402 · 量化加密预测与信号引擎

Zero-API-key BTC/ETH/SOL 60-minute probabilistic forecast, multi-asset RSI-14/EMA/MACD/ATR quant signals, and Fear & Greed + DefiLlama macro risk regime oracle via Base USDC x402 & MCP.

[![Glama MCP](https://glama.ai/mcp/connectors/io.github.gewenbo01-debug/quantpulse-x402/badges/score.svg)](https://glama.ai/mcp/connectors/io.github.gewenbo01-debug/quantpulse-x402)
[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-gewenbo01-debug-quantpulse-x402-acdeb1f6/badge.svg)](https://www.tensorblock.co/mcp/servers/github-gewenbo01-debug-quantpulse-x402-acdeb1f6)


## Links

- **Live:** [quantpulse.psyverse.fun](https://quantpulse.psyverse.fun)
- **OpenAPI:** [quantpulse.psyverse.fun/openapi.json](https://quantpulse.psyverse.fun/openapi.json)
- **MCP Endpoint:** `https://quantpulse.psyverse.fun/mcp`
- **GitHub:** [github.com/gewenbo01-debug/quantpulse-x402](https://github.com/gewenbo01-debug/quantpulse-x402)
- **Payment Portal:** [psyverse.fun/payment](https://psyverse.fun/payment)
- **All-50-Kit Bundle ($59):** [sovereign-ai.psyverse.fun](https://sovereign-ai.psyverse.fun)

## Paid x402 Routes (Base Mainnet USDC)

- `GET/POST /api/quant/forecast-1h` (`$0.003`) — 60-min pUp/pDown/pFlat probabilities, 68%/95% volatility bands, RSI-14, EMA-9/21/50, Coinbase-OKX perp basis & SHA-256 receipt
- `GET/POST /api/quant/signals` (`$0.002`) — Up to 6 assets RSI-14, MACD histogram, ATR-14%, Bollinger Z-score & annualized vol matrix
- `GET/POST /api/quant/regime` (`$0.002`) — Alternative.me Fear & Greed slope, DefiLlama top-25 stablecoin 7d liquidity growth, chain TVL & Kelly multiplier

## Local CLI / stdio MCP

```bash
npx -y github:gewenbo01-debug/quantpulse-x402 --sample
npx -y github:gewenbo01-debug/quantpulse-x402 --forecast BTC
npx -y github:gewenbo01-debug/quantpulse-x402 --signals BTC,ETH,SOL
npx -y github:gewenbo01-debug/quantpulse-x402 --stdio
```

## Stack

Zero-dependency Node.js ESM (`>= 20`), Streamable HTTP & stdio MCP, Base USDC x402 v2+v1, Vercel Serverless.

## About

Part of the [Psyverse](https://psyverse.fun) portfolio by [Gewenbo](https://psyverse.fun).
