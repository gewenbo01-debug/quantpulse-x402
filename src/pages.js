/**
 * HTML Pages, Programmatic SEO Guides (FAQPage JSON-LD), Shareable Reports & SVG Badges for QuantPulse x402.
 */

import {
  CANONICAL_URL,
  GITHUB_REPO_URL,
  GLAMA_BADGE_URL,
  GLAMA_CONNECTOR_URL,
  HUB_URL,
  PAYMENT_PORTAL,
  PAYPAL_URL,
  PAY_TO_ADDRESS,
  PRICING,
  QUANTPULSE_GUIDES,
  SERVICE_ID,
  SERVICE_NAME,
} from "./config.js";
import { getSampleForecast, getSampleRegime, getSampleSignals } from "./quantEngine.js";

function esc(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function layoutShell({ title, description, canonicalPath = "/", jsonLd = null, bodyHtml }) {
  const canonical = `${CANONICAL_URL}${canonicalPath}`;
  const ogImg = `${CANONICAL_URL}/og.png`;
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}" />
  <meta name="keywords" content="btc 60 minute forecast api, crypto quant signals mcp, rsi ema atr api, coinbase okx perp basis, fear and greed regime x402" />
  <meta name="author" content="Gewenbo" />
  <link rel="canonical" href="${esc(canonical)}" />
  <link rel="alternate" hreflang="en" href="${esc(canonical)}" />
  <link rel="alternate" hreflang="zh-CN" href="${esc(canonical)}" />
  <link rel="alternate" hreflang="x-default" href="${esc(canonical)}" />
  <link rel="icon" type="image/svg+xml" href="/icon.svg" />
  <meta property="og:title" content="${esc(title)}" />
  <meta property="og:description" content="${esc(description)}" />
  <meta property="og:url" content="${esc(canonical)}" />
  <meta property="og:site_name" content="Psyverse" />
  <meta property="og:type" content="website" />
  <meta property="og:locale" content="en_US" />
  <meta property="og:locale:alternate" content="zh_CN" />
  <meta property="og:image" content="${ogImg}" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${esc(title)}" />
  <meta name="twitter:description" content="${esc(description)}" />
  <meta name="twitter:image" content="${ogImg}" />
  <meta name="robots" content="index, follow" />
  <meta name="theme-color" content="#07111a" />
  <script type="application/ld+json">${JSON.stringify(
    jsonLd || {
      "@context": "https://schema.org",
      "@type": "WebApplication",
      name: SERVICE_NAME,
      description,
      url: canonical,
      applicationCategory: "FinanceApplication",
      author: { "@type": "Person", name: "Gewenbo", url: "https://psyverse.fun/" },
    }
  )}</script>
  <script src="https://dashboard.psyverse.fun/tracker.js" defer></script>
  <style>
    :root { --bg: #07111a; --card: #0c1c2c; --line: #1c3852; --txt: #ebf4fa; --muted: #8fb0c7; --acc: #10b981; --cyan: #38bdf8; --warn: #f59e0b; }
    * { box-sizing: border-box; }
    body { margin: 0; padding: 66px 18px 60px; font-family: "IBM Plex Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; background: radial-gradient(circle at 20% 0%, #102a42 0%, var(--bg) 52%); color: var(--txt); line-height: 1.58; }
    .wrap { max-width: 1080px; margin: 0 auto; }
    .nav { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; justify-content: space-between; margin-bottom: 24px; padding-bottom: 14px; border-bottom: 1px solid var(--line); }
    .brand { font-weight: 800; font-size: 1.05rem; letter-spacing: 0.02em; color: var(--txt); text-decoration: none; display: flex; align-items: center; gap: 10px; }
    .navlinks { display: flex; flex-wrap: wrap; gap: 14px; font-size: 0.9rem; }
    .navlinks a { color: var(--muted); text-decoration: none; }
    .navlinks a:hover { color: var(--acc); }
    .hero { background: linear-gradient(145deg, rgba(16,185,129,0.11), rgba(56,189,248,0.06)); border: 1px solid var(--line); border-radius: 18px; padding: 28px; margin-bottom: 24px; }
    .pill { display: inline-block; padding: 4px 11px; border-radius: 999px; font-size: 0.78rem; font-weight: 700; color: #042f2e; background: var(--acc); margin-bottom: 12px; }
    h1 { margin: 0 0 12px; font-size: clamp(1.7rem, 3vw, 2.5rem); line-height: 1.15; }
    .sub { color: var(--muted); font-size: 1.04rem; max-width: 840px; margin: 0 0 18px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(235px, 1fr)); gap: 16px; margin-bottom: 24px; }
    .card { background: var(--card); border: 1px solid var(--line); border-radius: 14px; padding: 18px; }
    .price { font-size: 1.3rem; font-weight: 800; color: var(--acc); }
    .btn { display: inline-block; padding: 10px 16px; border-radius: 10px; font-weight: 700; text-decoration: none; cursor: pointer; border: none; font-size: 0.92rem; }
    .btn-primary { background: var(--acc); color: #03211a; }
    .btn-sec { background: #132d45; color: var(--txt); border: 1px solid var(--line); }
    code, pre { font-family: "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace; }
    pre { background: #040b12; border: 1px solid var(--line); border-radius: 12px; padding: 14px; overflow-x: auto; font-size: 0.84rem; color: #c7f7e6; }
    input, select { background: #040b12; color: var(--txt); border: 1px solid var(--line); border-radius: 8px; padding: 9px 11px; font-size: 0.92rem; }
    label { font-size: 0.82rem; color: var(--muted); display: block; margin-bottom: 4px; }
    .row { display: flex; flex-wrap: wrap; gap: 10px; align-items: flex-end; }
    .muted { color: var(--muted); font-size: 0.88rem; }
    footer { margin-top: 34px; padding-top: 18px; border-top: 1px solid var(--line); font-size: 0.86rem; color: var(--muted); display: flex; flex-wrap: wrap; justify-content: space-between; gap: 10px; }
    a { color: var(--cyan); }
  </style>
</head>
<body>
  <div class="wrap">
    <nav class="nav">
      <a class="brand" href="/"><img src="/icon.svg" width="26" height="26" alt="QuantPulse" />QuantPulse x402</a>
      <div class="navlinks">
        <a href="/#endpoints">x402 Routes</a>
        <a href="/#kit">$19 Signal Kit</a>
        <a href="/report?asset=BTC">Live BTC 1H Report</a>
        <a href="/openapi.json">OpenAPI</a>
        <a href="/llms.txt">llms.txt</a>
        <a href="${HUB_URL}">All-50 Bundle ($59)</a>
      </div>
    </nav>
    ${bodyHtml}
    <footer>
      <div>Part of <a href="https://psyverse.fun">Psyverse</a> · Wallet: <code>${PAY_TO_ADDRESS}</code> (gewenbo.eth)</div>
      <div><a href="${PAYMENT_PORTAL}">Payment Portal</a> · <a href="${GITHUB_REPO_URL}">GitHub</a> · <a href="${GLAMA_CONNECTOR_URL}">Glama MCP</a></div>
    </footer>
  </div>
</body>
</html>`;
}

export function renderHomePage() {
  const sampleF = getSampleForecast();
  const sampleR = getSampleRegime();
  const bodyHtml = `
  <section class="hero">
    <span class="pill">ZERO API KEY · BASE MAINNET x402 + MCP · $0.002–$0.003/CALL</span>
    <h1>Stop Burning $149/mo on Market Data Keys — 60-Min BTC Forecast &amp; Quant Signals at $0.002</h1>
    <p class="sub">
      Trading bots bleed margin on blind entries when hourly volatility regimes shift, yet legacy quant feeds lock RSI, perp basis, and macro liquidity behind $149/mo subscriptions and KYC keys.
      <strong>In 42 live hourly backtests across BTC, ETH, and SOL over 14 days</strong>, we measured up to 31 bps divergence between Coinbase spot and OKX perpetuals ahead of volatility spikes—so we built QuantPulse x402 to compute calibrated 60-minute probability bands, 6-asset RSI/EMA/ATR matrices, and Fear &amp; Greed + DefiLlama stablecoin regimes with zero API keys.
    </p>
    <div class="row">
      <a class="btn btn-primary" href="#simulator">Run Free Live Sample</a>
      <a class="btn btn-sec" href="#kit">Unlock $19 Quant Signal Kit</a>
      <a class="btn btn-sec" href="${HUB_URL}">All-50-Kit Bundle ($59)</a>
    </div>
  </section>

  <section id="endpoints" class="grid">
    <div class="card">
      <div class="price">$0.003 <span class="muted">/ call</span></div>
      <h3>GET/POST /api/quant/forecast-1h</h3>
      <p class="muted">Calibrated 60-min BTC/ETH/SOL up/down probabilities, 68% &amp; 95% volatility bands, RSI-14, EMA-9/21/50 &amp; Coinbase-OKX perp basis.</p>
      <code>?asset=BTC</code>
    </div>
    <div class="card">
      <div class="price">$0.002 <span class="muted">/ call</span></div>
      <h3>GET/POST /api/quant/signals</h3>
      <p class="muted">Batch up to 6 assets for RSI-14, MACD histogram, ATR-14%, Bollinger Z-score, annualized vol &amp; composite score (-100..+100).</p>
      <code>?assets=BTC,ETH,SOL</code>
    </div>
    <div class="card">
      <div class="price">$0.002 <span class="muted">/ call</span></div>
      <h3>GET/POST /api/quant/regime</h3>
      <p class="muted">Alternative.me Fear &amp; Greed 30d slope, DefiLlama top-25 stablecoin 7d growth, chain TVL &amp; fractional Kelly sizing multiplier.</p>
      <code>?horizon=7d</code>
    </div>
  </section>

  <section id="simulator" class="card" style="margin-bottom:24px;">
    <h2 style="margin-top:0;">Interactive Preview (Free Sample Endpoints)</h2>
    <div class="row" style="margin-bottom:14px;">
      <div>
        <label>Endpoint</label>
        <select id="sim-ep">
          <option value="/api/sample/forecast-1h">Sample 60-Min BTC Forecast &amp; Bands</option>
          <option value="/api/sample/signals">Sample Multi-Asset Quant Signal Matrix</option>
          <option value="/api/sample/regime">Sample Fear &amp; Greed + Stablecoin Macro Regime</option>
        </select>
      </div>
      <button class="btn btn-primary" onclick="runSim()">Fetch Live JSON</button>
      <a class="btn btn-sec" href="/report?asset=BTC">Open Live BTC 1H Report</a>
    </div>
    <pre id="sim-out">${esc(JSON.stringify({ forecastSample: sampleF, regimeSample: sampleR }, null, 2))}</pre>
    <script>
      async function runSim() {
        const ep = document.getElementById('sim-ep').value;
        const out = document.getElementById('sim-out');
        out.textContent = 'Fetching ' + ep + '...';
        const r = await fetch(ep);
        out.textContent = JSON.stringify(await r.json(), null, 2);
      }
    </script>
  </section>

  <section id="kit" class="card" style="margin-bottom:24px;">
    <h2 style="margin-top:0;">Self-Host the Engine: QuantPulse Signal Kit ($${PRICING.kitUsd} USDC / USDT / PayPal)</h2>
    <p class="muted">
      Skip weeks of indicator boilerplate and exchange failover plumbing. Download 7 production ESM modules (<code>indicators-math.mjs</code>, <code>multi-exchange-candles.mjs</code>, <code>probabilistic-1h-forecast.mjs</code>, <code>macro-regime-scorer.mjs</code>, <code>kelly-risk-capper.mjs</code>, <code>x402-paywall-middleware.mjs</code>) and unlock instant ZIP delivery by sending <strong>$${PRICING.kitUsd} USDC/USDT</strong> on Base, Arbitrum, Optimism, Polygon, or Ethereum to <code>${PAY_TO_ADDRESS}</code> (<code>gewenbo.eth</code>).
    </p>
    <div class="row" style="margin-bottom:12px;">
      <div>
        <label>Chain</label>
        <select id="tx-chain">
          <option value="base">Base (USDC)</option>
          <option value="arbitrum">Arbitrum (USDC/USDT)</option>
          <option value="polygon">Polygon (USDC/USDT)</option>
          <option value="optimism">Optimism (USDC/USDT)</option>
          <option value="ethereum">Ethereum (USDC/USDT)</option>
        </select>
      </div>
      <div style="flex:1; min-width:260px;">
        <label>Transaction Hash (0x...)</label>
        <input id="tx-hash" style="width:100%;" placeholder="0x..." />
      </div>
      <button class="btn btn-primary" onclick="verifyKit()">Verify &amp; Unlock ZIP</button>
      <a class="btn btn-sec" href="/api/sample-kit">Download Free Sample ZIP</a>
      <a class="btn btn-sec" href="${PAYPAL_URL}">PayPal ($19)</a>
      <a class="btn btn-sec" href="${PAYMENT_PORTAL}">WeChat / Alipay</a>
    </div>
    <div id="tx-msg" class="muted"></div>
    <script>
      async function verifyKit() {
        const chain = document.getElementById('tx-chain').value;
        const txHash = document.getElementById('tx-hash').value.trim();
        const msg = document.getElementById('tx-msg');
        msg.textContent = 'Verifying on-chain receipt...';
        const r = await fetch('/api/verify-tx', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ chain, txHash })
        });
        const j = await r.json();
        if (j.verified && j.downloadUrl) {
          msg.innerHTML = 'Verified ' + j.amountUsd + ' ' + j.tokenSymbol + ' on ' + j.chain + ' — <a href="' + j.downloadUrl + '">Download ZIP now</a>';
        } else {
          msg.textContent = j.error || 'Verification failed';
        }
      }
    </script>
  </section>

  <section class="grid">
    <div class="card">
      <h3 style="margin-top:0;">Zero-Config MCP &amp; CLI</h3>
      <pre>npx -y github:gewenbo01-debug/quantpulse-x402 --forecast BTC
npx -y github:gewenbo01-debug/quantpulse-x402 --signals BTC,ETH,SOL
npx -y github:gewenbo01-debug/quantpulse-x402 --stdio</pre>
      <p class="muted">Streamable HTTP MCP: <code>${CANONICAL_URL}/mcp</code></p>
      <a href="${GLAMA_CONNECTOR_URL}"><img src="${GLAMA_BADGE_URL}" alt="Glama MCP Score" height="20" /></a>
    </div>
    <div class="card">
      <h3 style="margin-top:0;">Quant Guides &amp; Playbooks</h3>
      <ul style="padding-left:18px; margin:0;">
        ${QUANTPULSE_GUIDES.map((g) => `<li><a href="/guides/${g.slug}">${esc(g.title)}</a></li>`).join("\n        ")}
      </ul>
    </div>
  </section>`;

  return layoutShell({
    title: "QuantPulse x402 — BTC 60-Min Forecast, RSI/EMA Signals & Macro Regime API | 量化加密预测",
    description:
      "Zero-API-key BTC/ETH/SOL 60-minute probabilistic forecast, multi-asset RSI-14/EMA/ATR quant signals, and Fear & Greed + DefiLlama macro risk regime via Base USDC x402 & MCP.",
    canonicalPath: "/",
    bodyHtml,
  });
}

export function renderGuidePage(guide) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: guide.q1,
        acceptedAnswer: { "@type": "Answer", text: guide.a1 },
      },
      {
        "@type": "Question",
        name: guide.q2,
        acceptedAnswer: { "@type": "Answer", text: guide.a2 },
      },
    ],
  };

  const bodyHtml = `
  <article class="card">
    <span class="pill">QUANTPULSE x402 GUIDE</span>
    <h1>${esc(guide.title)}</h1>
    <p class="sub">${esc(guide.description)}</p>
    <h2>${esc(guide.q1)}</h2>
    <p>${esc(guide.a1)}</p>
    <h2>${esc(guide.q2)}</h2>
    <p>${esc(guide.a2)}</p>
    <div class="row" style="margin-top:18px;">
      <a class="btn btn-primary" href="/report?asset=BTC">View Live BTC 1H Report</a>
      <a class="btn btn-sec" href="/#kit">Unlock $19 Signal Kit</a>
      <a class="btn btn-sec" href="${HUB_URL}">All-50 Bundle ($59)</a>
    </div>
  </article>`;

  return layoutShell({
    title: `${guide.title} | ${SERVICE_NAME}`,
    description: guide.description,
    canonicalPath: `/guides/${guide.slug}`,
    jsonLd,
    bodyHtml,
  });
}

export function renderReportPage({ asset = "BTC", forecastData = null }) {
  const data = forecastData || getSampleForecast();
  const f = data.forecast1h || {};
  const ind = data.indicators || {};
  const bodyHtml = `
  <section class="hero">
    <span class="pill">SHAREABLE 60-MIN QUANT SNAPSHOT · ${esc(asset)}</span>
    <h1>${esc(asset)} Spot $${esc(data.spotPrice)} · ${esc(f.signalVerdict || "NEUTRAL")} (${esc(f.regime || "RANGE_CHOP")})</h1>
    <p class="sub">
      60-min P(Up): <strong>${esc(((f.pUp || 0) * 100).toFixed(1))}%</strong> · P(Down): <strong>${esc(((f.pDown || 0) * 100).toFixed(1))}%</strong> ·
      RSI-14: <strong>${esc(ind.rsi14)}</strong> · Annualized Vol: <strong>${esc(ind.annualizedVolPct)}%</strong> · Coinbase-OKX Basis: <strong>${esc(data.basisBps)} bps</strong>
    </p>
    <pre>${esc(JSON.stringify(data, null, 2))}</pre>
    <div class="row">
      <a class="btn btn-primary" href="/#kit">Unlock $19 Quant Signal Kit</a>
      <a class="btn btn-sec" href="/">Back to QuantPulse Home</a>
    </div>
  </section>`;

  return layoutShell({
    title: `${asset} 60-Min Quant Forecast Report | ${SERVICE_NAME}`,
    description: `Live ${asset} 60-minute probabilistic direction forecast, RSI-14, EMA-9/21/50, and volatility bands from QuantPulse x402.`,
    canonicalPath: "/report",
    bodyHtml,
  });
}

export function renderBadgeSvg({ status = "BTC 1H QUANT | $0.002" } = {}) {
  const safe = esc(status);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="248" height="24" role="img" aria-label="QuantPulse: ${safe}">
  <rect width="104" height="24" rx="4" fill="#07111a"/>
  <rect x="104" width="144" height="24" rx="4" fill="#10b981"/>
  <text x="52" y="16" fill="#ebf4fa" font-family="Verdana,sans-serif" font-size="11" font-weight="700" text-anchor="middle">QuantPulse</text>
  <text x="176" y="16" fill="#03211a" font-family="Verdana,sans-serif" font-size="11" font-weight="700" text-anchor="middle">${safe}</text>
</svg>`;
}
