/**
 * x402 Payment Required (v2 + v1) verification and settlement via PayAI Facilitator on Base Mainnet.
 */

import { BASE_USDC_ADDRESS, FACILITATOR_URL, PAYMENT_PORTAL, PAY_TO_ADDRESS } from "./config.js";
import { getSampleForecast } from "./quantEngine.js";

export function buildPaymentRequirements({ amountAtomic, resourceUrl, description }) {
  return {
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
  };
}

export function buildPaymentRequiredBody({
  amountAtomic,
  resourceUrl,
  description,
  bazaarMeta = null,
}) {
  const requirements = buildPaymentRequirements({ amountAtomic, resourceUrl, description });
  const priceUsd = (Number(amountAtomic) / 1e6).toFixed(4).replace(/0+$/, "").replace(/\.$/, "");
  const method = bazaarMeta?.method || "GET";
  const queryParams = bazaarMeta?.queryParams || {};
  const bodyParams = bazaarMeta?.bodyParams || {};
  const outputExample = bazaarMeta?.outputExample || getSampleForecast();

  const inputSchemaProps =
    method === "GET"
      ? {
          queryParams: {
            type: "object",
            properties: Object.fromEntries(
              Object.keys(queryParams).map((k) => [k, { type: "string" }])
            ),
            required: Object.keys(queryParams),
          },
        }
      : {
          body: {
            type: "object",
            properties: Object.fromEntries(
              Object.keys(bodyParams).map((k) => [k, { type: "string" }])
            ),
            required: Object.keys(bodyParams),
          },
        };

  return {
    x402Version: 2,
    error: "Payment Required",
    message: `This endpoint requires $${priceUsd} USDC on Base (eip155:8453) via x402.`,
    resource: {
      url: resourceUrl,
      description,
      mimeType: "application/json",
    },
    accepts: [requirements],
    extensions: {
      bazaar: {
        name: "QuantPulse x402",
        discoverable: true,
        category: "finance",
        tags: ["btc-forecast", "quant-signals", "rsi-ema-atr", "fear-and-greed", "volatility", "x402"],
        info: {
          input: {
            type: "http",
            method,
            ...(method === "GET" ? { queryParams } : { bodyParams }),
            headers: {
              "PAYMENT-SIGNATURE": "x402 EIP-3009 USDC payment signature (Base mainnet)",
            },
          },
          output: {
            type: "json",
            example: outputExample,
          },
        },
        schema: {
          $schema: "https://json-schema.org/draft/2020-12/schema",
          type: "object",
          properties: {
            input: {
              type: "object",
              properties: {
                method: { type: "string", const: method },
                ...inputSchemaProps,
              },
              required: ["method", method === "GET" ? "queryParams" : "body"],
            },
            output: {
              type: "object",
              properties: {
                type: { type: "string", const: "json" },
                example: { type: "object" },
              },
              required: ["type"],
            },
          },
          required: ["input", "output"],
        },
      },
    },
    human_fallback: {
      payment_portal: PAYMENT_PORTAL,
      ens: "gewenbo.eth",
      wallet: PAY_TO_ADDRESS,
      note: "For the $19 QuantPulse Signal Kit ZIP, verify txHash on-chain or visit psyverse.fun/payment.",
    },
  };
}

export function encodeBase64Json(obj) {
  return Buffer.from(JSON.stringify(obj), "utf8").toString("base64");
}

export function buildCompactPaymentHeader({ amountAtomic, resourceUrl, description }) {
  return encodeBase64Json({
    x402Version: 2,
    accepts: [buildPaymentRequirements({ amountAtomic, resourceUrl, description })],
  });
}

export function extractPaymentHeader(headers = {}) {
  const sig = headers["payment-signature"] || headers["x-payment"];
  if (!sig || typeof sig !== "string") return null;
  const trimmed = sig.trim();
  if (!trimmed) return null;
  try {
    if (trimmed.startsWith("{")) return JSON.parse(trimmed);
    return JSON.parse(Buffer.from(trimmed, "base64").toString("utf8"));
  } catch {
    return null;
  }
}

function normalizePaymentPayload(paymentPayload, expectedRequirements) {
  if (!paymentPayload || typeof paymentPayload !== "object") return paymentPayload;
  if (paymentPayload.x402Version === 1 && !paymentPayload.accepted) {
    return {
      ...paymentPayload,
      x402Version: 2,
      accepted: {
        ...expectedRequirements,
        maxAmountRequired: expectedRequirements.amount,
      },
    };
  }
  if (paymentPayload.accepted && typeof paymentPayload.accepted === "object") {
    const acc = { ...paymentPayload.accepted };
    if (!acc.amount && acc.maxAmountRequired) acc.amount = String(acc.maxAmountRequired);
    if (!acc.maxAmountRequired && acc.amount) acc.maxAmountRequired = String(acc.amount);
    return { ...paymentPayload, accepted: acc };
  }
  return {
    ...paymentPayload,
    accepted: {
      ...expectedRequirements,
      maxAmountRequired: expectedRequirements.amount,
    },
  };
}

export async function verifyAndSettleX402({
  paymentPayload,
  amountAtomic,
  resourceUrl,
  description,
  fetchFn = fetch,
}) {
  const paymentRequirements = buildPaymentRequirements({ amountAtomic, resourceUrl, description });
  const normalizedPayload = normalizePaymentPayload(paymentPayload, paymentRequirements);
  const v1Requirements = {
    ...paymentRequirements,
    maxAmountRequired: paymentRequirements.amount,
  };

  const verifyRes = await fetchFn(`${FACILITATOR_URL}/verify`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      x402Version: normalizedPayload?.x402Version || 2,
      paymentPayload: normalizedPayload,
      paymentRequirements: v1Requirements,
    }),
    signal: AbortSignal.timeout(8000),
  });
  const verifyJson = await verifyRes.json().catch(() => ({}));
  if (!verifyRes.ok || verifyJson?.isValid === false) {
    return {
      ok: false,
      reason: verifyJson?.invalidReason || verifyJson?.error || `Verify HTTP ${verifyRes.status}`,
    };
  }

  const settleRes = await fetchFn(`${FACILITATOR_URL}/settle`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      x402Version: normalizedPayload?.x402Version || 2,
      paymentPayload: normalizedPayload,
      paymentRequirements: v1Requirements,
    }),
    signal: AbortSignal.timeout(12000),
  });
  const settleJson = await settleRes.json().catch(() => ({}));
  if (!settleRes.ok || settleJson?.success === false) {
    return {
      ok: false,
      reason: settleJson?.errorReason || settleJson?.error || `Settle HTTP ${settleRes.status}`,
    };
  }

  return {
    ok: true,
    payer: verifyJson?.payer || settleJson?.payer || "verified-payer",
    settlement: {
      transaction: settleJson?.transaction || null,
      network: settleJson?.network || "eip155:8453",
      payer: verifyJson?.payer || settleJson?.payer || null,
    },
  };
}
