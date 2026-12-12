import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import http from "node:http";
import path from "node:path";
import { PAY_TO_ADDRESS } from "../src/config.js";
import {
  computeATR,
  computeBollinger,
  computeEMA,
  computeMACD,
  computeRSI,
  computeRealizedVol,
  fetchForecast1h,
  fetchMacroRegime,
  fetchMultiSignals,
  validateForecastParams,
  validateRegimeParams,
  validateSignalsParams,
} from "../src/quantEngine.js";
import { routeRequest } from "../src/router.js";
import {
  buildZipBuffer,
  evaluateStablecoinReceipt,
  getKitManifest,
  verifyKitToken,
  verifyOnChainStablecoinOrder,
} from "../src/txVerifier.js";

function buildMockCandles(count = 60, startPrice = 47000, step = 18) {
  const out = [];
  const baseTs = 1797000000;
  for (let i = 0; i < count; i++) {
    const close = startPrice + i * step + Math.sin(i / 2) * 45;
    const open = close - step * 0.6;
    const high = Math.max(open, close) + 65;
    const low = Math.min(open, close) - 55;
    out.push({ ts: (baseTs + i * 3600) * 1000, open, high, low, close, volume: 120 + (i % 5) * 15 });
  }
  return out;
}

function mockFetchFactory({ failCoinbase = false } = {}) {
  const mockCandles = buildMockCandles(60);
  return async (url, opts = {}) => {
    const u = String(url);
    if (u.includes("api.exchange.coinbase.com")) {
      if (failCoinbase) return new Response("err", { status: 503 });
      const cbRows = [...mockCandles]
        .reverse()
        .map((c) => [Math.floor(c.ts / 1000), c.low, c.high, c.open, c.close, c.volume]);
      return new Response(JSON.stringify(cbRows), { status: 200 });
    }
    if (u.includes("okx.com")) {
      const okxRows = [...mockCandles]
        .reverse()
        .map((c) => [String(c.ts), String(c.open), String(c.high), String(c.low), String(c.close + 8), String(c.volume)]);
      return new Response(JSON.stringify({ code: "0", data: okxRows }), { status: 200 });
    }
    if (u.includes("alternative.me/fng")) {
      return new Response(
        JSON.stringify({
          data: [
            { value: "24", value_classification: "Extreme Fear", timestamp: "1797100000" },
            { value: "20", value_classification: "Extreme Fear", timestamp: "1797013600" },
            { value: "22", value_classification: "Extreme Fear", timestamp: "1796927200" },
          ],
        }),
        { status: 200 }
      );
    }
    if (u.includes("stablecoins.llama.fi")) {
      return new Response(
        JSON.stringify({
          peggedAssets: [
            { circulating: { peggedUSD: 140000000000 }, circulatingPrevWeek: { peggedUSD: 138500000000 } },
            { circulating: { peggedUSD: 60000000000 }, circulatingPrevWeek: { peggedUSD: 59800000000 } },
          ],
        }),
        { status: 200 }
      );
    }
    if (u.includes("api.llama.fi/v2/chains")) {
      return new Response(
        JSON.stringify([
          { name: "Ethereum", tvl: 54000000000 },
          { name: "Solana", tvl: 8900000000 },
          { name: "Base", tvl: 3400000000 },
        ]),
        { status: 200 }
      );
    }
    if (u.includes("coingecko.com")) {
      return new Response(
        JSON.stringify({ data: { market_cap_percentage: { btc: 56.4 }, market_cap_change_percentage_24h_usd: 1.2 } }),
        { status: 200 }
      );
    }
    if (opts.method === "POST") {
      const rpc = JSON.parse(opts.body);
      if (rpc.method === "eth_getTransactionReceipt") {
        const paddedTarget = "0x" + PAY_TO_ADDRESS.slice(2).toLowerCase().padStart(64, "0");
        const paddedPayer = "0x" + "1".repeat(64);
        return new Response(
          JSON.stringify({
            jsonrpc: "2.0",
            id: 1,
            result: {
              status: "0x1",
              from: "0x1111111111111111111111111111111111111111",
              logs: [
                {
                  address: "0xaf88d065e77c8cC2239327C5EDb3A432268e5831",
                  topics: [
                    "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef",
                    paddedPayer,
                    paddedTarget,
                  ],
                  data: "0x" + (19_000_000n).toString(16).padStart(64, "0"),
                },
              ],
            },
          }),
          { status: 200 }
        );
      }
    }
    return new Response("not found", { status: 404 });
  };
}

async function runTests() {
  // 1. Math & validation unit tests
  const closes = [100, 102, 101, 104, 106, 105, 108, 110, 109, 112, 114, 113, 116, 118, 120, 122, 121, 124, 126, 128, 130, 132, 134, 136, 138, 140, 142];
  assert.equal(computeEMA(closes, 9).length, closes.length);
  const rsi = computeRSI(closes, 14);
  assert.ok(rsi > 60 && rsi <= 100);
  const macd = computeMACD(closes);
  assert.ok(macd.macdLine > 0);
  const candles = buildMockCandles(30);
  assert.ok(computeATR(candles, 14) > 0);
  const bb = computeBollinger(closes, 20, 2);
  assert.ok(bb.upper > bb.mean && bb.mean > bb.lower);
  const vol = computeRealizedVol(closes);
  assert.ok(vol.hourlySigma > 0 && vol.annualizedVolPct > 0);

  assert.ok(validateForecastParams({ asset: "FAKECOIN" }));
  assert.equal(validateForecastParams({ asset: "BTC" }), null);
  assert.ok(validateSignalsParams({ assets: "BTC,ETH,SOL,AVAX,DOGE,LINK,SUI" }));
  assert.equal(validateSignalsParams({ assets: "BTC,ETH,SOL" }), null);
  assert.ok(validateRegimeParams({ horizon: "99y" }));
  assert.equal(validateRegimeParams({ horizon: "7d" }), null);

  // 2. Engine primary + failover tests
  const f1 = await fetchForecast1h({ asset: "BTC" }, mockFetchFactory());
  assert.equal(f1.ok, true);
  assert.equal(f1.source, "coinbase-exchange");
  assert.ok(Math.abs(f1.forecast1h.pUp + f1.forecast1h.pDown + f1.forecast1h.pFlat - 1) < 0.01);
  assert.ok(f1.forecast1h.band95[0] < f1.forecast1h.band68[0]);
  assert.ok(f1.auditReceipt.length === 64);

  const fFail = await fetchForecast1h({ asset: "ETH" }, mockFetchFactory({ failCoinbase: true }));
  assert.equal(fFail.source, "okx-swap");

  const sig = await fetchMultiSignals({ assets: "BTC,ETH,SOL" }, mockFetchFactory());
  assert.equal(sig.count, 3);
  assert.equal(sig.signals.length, 3);

  const reg = await fetchMacroRegime({ horizon: "7d" }, mockFetchFactory());
  assert.equal(reg.ok, true);
  assert.ok(reg.stablecoins.top25TotalUsd > 0);
  assert.ok(reg.kellyMultiplier > 0 && reg.kellyMultiplier <= 1);

  // 3. ZIP, manifest & 5-chain tx verifier
  const zip = buildZipBuffer();
  assert.equal(zip.slice(0, 2).toString("utf8"), "PK");
  const manifest = getKitManifest();
  assert.equal(manifest.totalFiles, 7);

  const arbVerify = await verifyOnChainStablecoinOrder({
    chain: "arbitrum",
    txHash: "0x" + "a".repeat(64),
    fetchFn: mockFetchFactory(),
  });
  assert.equal(arbVerify.verified, true);
  assert.equal(arbVerify.tokenSymbol, "USDC");
  const tokenCheck = verifyKitToken(arbVerify.orderToken);
  assert.equal(tokenCheck.valid, true);
  const badCheck = evaluateStablecoinReceipt({ receipt: { status: "0x0", logs: [] }, chainKey: "base" });
  assert.equal(badCheck.verified, false);

  // 4. Live HTTP router integration tests
  const server = http.createServer((req, res) => routeRequest(req, res, { fetchFn: mockFetchFactory() }));
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;

  try {
    for (const p of [
      "/",
      "/icon.svg",
      "/robots.txt",
      "/sitemap.xml",
      "/llms.txt",
      "/.well-known/x402.json",
      "/.well-known/mcp.json",
      "/openapi.json",
      "/api/health",
      "/api/kit-manifest",
      "/api/sample-kit",
      "/api/sample/forecast-1h",
      "/api/sample/signals",
      "/api/sample/regime",
      "/badge.svg?asset=BTC",
      "/report?asset=BTC",
      "/guides/btc-60-minute-forecast-api",
    ]) {
      const r = await fetch(`${base}${p}`);
      assert.equal(r.status, 200, `Expected 200 for ${p}`);
    }

    const headRoot = await fetch(`${base}/`, { method: "HEAD" });
    assert.equal(headRoot.status, 200);
    const headMap = await fetch(`${base}/sitemap.xml`, { method: "HEAD" });
    assert.equal(headMap.status, 200);

    const x402Spec = await (await fetch(`${base}/.well-known/x402.json`)).json();
    assert.equal(x402Spec.resources.length, 3);
    assert.ok(x402Spec.resources.every((u) => !u.includes("/sample")));

    for (const paidPath of ["/api/quant/forecast-1h", "/api/quant/signals", "/api/quant/regime"]) {
      const r = await fetch(`${base}${paidPath}`);
      assert.equal(r.status, 402, `Expected 402 for ${paidPath}`);
      assert.ok(r.headers.get("payment-required"));
      const decoded = JSON.parse(Buffer.from(r.headers.get("payment-required"), "base64").toString("utf8"));
      assert.equal(decoded.accepts[0].payTo.toLowerCase(), PAY_TO_ADDRESS.toLowerCase());
      assert.ok(decoded.extensions.bazaar.schema.properties.input.properties.queryParams);
    }

    const mcpRes = await (
      await fetch(`${base}/mcp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
      })
    ).json();
    assert.equal(mcpRes.result.tools.length, 6);
    assert.ok(mcpRes.result.tools.every((t) => t.annotations?.readOnlyHint === true));
  } finally {
    server.close();
  }

  // 5. CLI stdio & sample smoke
  const cliPath = path.resolve(process.cwd(), "bin/cli.mjs");
  const sampleOut = spawnSync("node", [cliPath, "--sample"], { encoding: "utf8" });
  assert.equal(sampleOut.status, 0);
  assert.ok(JSON.parse(sampleOut.stdout).forecast.ok);

  const stdioOut = spawnSync(
    "node",
    [cliPath, "--stdio"],
    {
      input: JSON.stringify({ jsonrpc: "2.0", id: 7, method: "tools/call", params: { name: "get_quant_forecast_1h", arguments: { sample: true } } }) + "\n",
      encoding: "utf8",
    }
  );
  assert.equal(stdioOut.status, 0);
  assert.ok(JSON.parse(stdioOut.stdout.trim()).result.content[0].text.includes("QuantPulse-1H-Probabilistic-v1"));

  console.log("ALL_QUANTPULSE_TESTS_PASSED (5/5 suites)");
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
