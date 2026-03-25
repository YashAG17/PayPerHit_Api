require("dotenv").config();

const express = require("express");
const cors = require("cors");
const { createPublicClient, decodeEventLog, http, getAddress } = require("viem");
const { foundry } = require("viem/chains");
const { payPerHitAbi } = require("../../abi/payPerHitAbi");

const app = express();
app.use(cors());
app.use(express.json());

function must(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable: ${name}`);
  return value;
}

const env = {
  RPC_URL: process.env.RPC_URL || "http://127.0.0.1:8545",
  CONTRACT_ADDRESS: getAddress(must("CONTRACT_ADDRESS")),
  PORT: Number(process.env.PORT || 3001)
};

const publicClient = createPublicClient({
  chain: foundry,
  transport: http(env.RPC_URL)
});

async function getPrice() {
  return publicClient.readContract({
    address: env.CONTRACT_ADDRESS,
    abi: payPerHitAbi,
    functionName: "apiPriceWei"
  });
}

app.get("/health", function (req, res) {
  res.json({ ok: true });
});

app.get("/config", async function (req, res) {
  try {
    const price = await getPrice();
    res.json({
      ok: true,
      contractAddress: env.CONTRACT_ADDRESS,
      apiPriceWei: price.toString(),
      chainId: 31337
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/protected/use", async function (req, res) {
  try {
    const { userAddress, txHash, endpoint } = req.body;

    if (!userAddress || !txHash || !endpoint) {
      return res.status(400).json({
        error: "userAddress, txHash, and endpoint are required"
      });
    }

    const normalizedUser = getAddress(userAddress);
    const receipt = await publicClient.getTransactionReceipt({ hash: txHash });

    if (receipt.status !== "success") {
      return res.status(400).json({ error: "transaction failed" });
    }

    const tx = await publicClient.getTransaction({ hash: txHash });
    const requiredPrice = await getPrice();

    if (!tx.to || getAddress(tx.to) !== env.CONTRACT_ADDRESS) {
      return res.status(400).json({ error: "transaction not sent to PayPerHit contract" });
    }

    if (getAddress(tx.from) !== normalizedUser) {
      return res.status(400).json({ error: "transaction sender does not match userAddress" });
    }

    if (tx.value !== requiredPrice) {
      return res.status(400).json({ error: "wrong payment amount" });
    }

    let validPayment = false;

    for (const log of receipt.logs) {
      if (getAddress(log.address) !== env.CONTRACT_ADDRESS) continue;

      try {
        const decoded = decodeEventLog({
          abi: payPerHitAbi,
          data: log.data,
          topics: log.topics
        });

        if (
          decoded.eventName === "ApiPaid" &&
          getAddress(decoded.args.user) === normalizedUser &&
          decoded.args.amount === requiredPrice &&
          decoded.args.endpoint === endpoint
        ) {
          validPayment = true;
          break;
        }
      } catch (e) {}
    }

    if (!validPayment) {
      return res.status(400).json({ error: "no valid ApiPaid event found for this request" });
    }

    let data;
    if (endpoint === "weather") {
      data = {
        city: "Delhi",
        temperature: "28C",
        condition: "Sunny",
        source: "protected-demo"
      };
    } else if (endpoint === "quote") {
      data = {
        quote: "Execution beats intention.",
        source: "protected-demo"
      };
    } else if (endpoint === "stats") {
      data = {
        usersToday: 184,
        requestsToday: 921,
        conversionRate: "6.4%",
        source: "protected-demo"
      };
    } else {
      data = {
        message: `Protected response unlocked for endpoint: ${endpoint}`
      };
    }

    res.json({
      ok: true,
      verified: true,
      data
    });
  } catch (err) {
    console.error("protected/use error:", err);
    res.status(500).json({ error: err.message });
  }
});

app.listen(env.PORT, function () {
  console.log(`PayPerHit API running on http://localhost:${env.PORT}`);
});