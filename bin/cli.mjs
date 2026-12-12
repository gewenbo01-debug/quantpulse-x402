#!/usr/bin/env node
import readline from "node:readline";
import {
  fetchForecast1h,
  fetchMacroRegime,
  fetchMultiSignals,
  getSampleForecast,
  getSampleRegime,
  getSampleSignals,
} from "../src/quantEngine.js";
import { handleMcpRequest } from "../src/mcp.js";

const args = process.argv.slice(2);

if (args.includes("--stdio")) {
  const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  rl.on("line", async (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    try {
      const rpc = JSON.parse(trimmed);
      const out = await handleMcpRequest(rpc);
      if (out !== null) process.stdout.write(JSON.stringify(out) + "\n");
    } catch (err) {
      process.stdout.write(
        JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32700, message: err.message } }) + "\n"
      );
    }
  });
} else if (args.includes("--sample")) {
  console.log(
    JSON.stringify(
      {
        forecast: getSampleForecast(),
        signals: getSampleSignals(),
        regime: getSampleRegime(),
      },
      null,
      2
    )
  );
} else if (args.includes("--forecast")) {
  const idx = args.indexOf("--forecast");
  const asset = args[idx + 1] && !args[idx + 1].startsWith("--") ? args[idx + 1] : "BTC";
  console.log(JSON.stringify(await fetchForecast1h({ asset }), null, 2));
} else if (args.includes("--signals")) {
  const idx = args.indexOf("--signals");
  const assets = args[idx + 1] && !args[idx + 1].startsWith("--") ? args[idx + 1] : "BTC,ETH,SOL";
  console.log(JSON.stringify(await fetchMultiSignals({ assets }), null, 2));
} else if (args.includes("--regime")) {
  const idx = args.indexOf("--regime");
  const horizon = args[idx + 1] && !args[idx + 1].startsWith("--") ? args[idx + 1] : "7d";
  console.log(JSON.stringify(await fetchMacroRegime({ horizon }), null, 2));
} else {
  console.log(`QuantPulse x402 CLI
Usage:
  quantpulse-x402 --sample
  quantpulse-x402 --forecast [BTC|ETH|SOL|...]
  quantpulse-x402 --signals [BTC,ETH,SOL]
  quantpulse-x402 --regime [24h|7d|30d]
  quantpulse-x402 --stdio`);
}
