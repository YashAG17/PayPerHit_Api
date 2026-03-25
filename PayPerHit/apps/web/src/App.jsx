import React, { useEffect, useState } from "react";
import { ethers } from "ethers";

const API_BASE = "http://localhost:3001";

const ABI = [
  "function payForApi(string endpoint) payable returns (uint256)",
  "function apiPriceWei() view returns (uint256)"
];

export default function App() {
  const [account, setAccount] = useState("");
  const [contractAddress, setContractAddress] = useState("");
  const [price, setPrice] = useState("");
  const [endpoint, setEndpoint] = useState("weather");
  const [status, setStatus] = useState("");
  const [result, setResult] = useState("");

  async function ensureAnvilNetwork() {
    if (!window.ethereum) throw new Error("MetaMask not found");

    try {
      await window.ethereum.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: "0x7A69" }]
      });
    } catch (err) {
      await window.ethereum.request({
        method: "wallet_addEthereumChain",
        params: [
          {
            chainId: "0x7A69",
            chainName: "Anvil Local",
            nativeCurrency: {
              name: "ETH",
              symbol: "ETH",
              decimals: 18
            },
            rpcUrls: ["http://127.0.0.1:8545"]
          }
        ]
      });
    }
  }

  async function connectWallet() {
    try {
      if (!window.ethereum) {
        alert("MetaMask not found");
        return;
      }

      await window.ethereum.request({ method: "eth_requestAccounts" });
      await ensureAnvilNetwork();

      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const addr = await signer.getAddress();
      setAccount(addr);
      setStatus("Wallet connected");
    } catch (err) {
      setStatus(err.message);
    }
  }

  async function loadConfig() {
    try {
      const res = await fetch(`${API_BASE}/config`);
      const data = await res.json();

      if (!data.ok) {
        setStatus(data.error || "Failed to load config");
        return;
      }

      setContractAddress(data.contractAddress);
      setPrice(data.apiPriceWei);
    } catch (err) {
      setStatus(err.message);
    }
  }

  async function payAndUseApi() {
    try {
      setResult("");

      if (!window.ethereum) {
        setStatus("MetaMask not found");
        return;
      }

      if (!account) {
        setStatus("Connect wallet first");
        return;
      }

      if (!contractAddress || !price) {
        setStatus("Missing contract config");
        return;
      }

      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const contract = new ethers.Contract(contractAddress, ABI, signer);

      setStatus("Confirm payment in MetaMask...");
      const tx = await contract.payForApi(endpoint, { value: price });

      setStatus(`Waiting for tx confirmation: ${tx.hash}`);
      await tx.wait();

      setStatus("Payment confirmed. Verifying with backend...");

      const res = await fetch(`${API_BASE}/protected/use`, {
        method: "POST",
        headers: {
          "content-type": "application/json"
        },
        body: JSON.stringify({
          userAddress: account,
          txHash: tx.hash,
          endpoint
        })
      });

      const data = await res.json();

      if (!data.ok) {
        setStatus(data.error || "Verification failed");
        return;
      }

      setStatus("Protected API unlocked successfully");
      setResult(JSON.stringify(data.data, null, 2));
    } catch (err) {
      console.error(err);
      setStatus(err.message || "Something went wrong");
    }
  }

  useEffect(() => {
    loadConfig();
  }, []);

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        <h1 style={styles.title}>PayPerHit API</h1>
        <p style={styles.subtitle}>
          One on-chain MetaMask payment unlocks one protected API response.
        </p>

        <div style={styles.infoBox}>
          <div><strong>Contract:</strong> {contractAddress || "loading..."}</div>
          <div><strong>Price:</strong> {price || "loading..."} wei</div>
        </div>

        {!account ? (
          <button style={styles.button} onClick={connectWallet}>
            Connect MetaMask
          </button>
        ) : (
          <div style={styles.infoBox}>
            <div><strong>Wallet:</strong> {account}</div>
          </div>
        )}

        <div style={styles.section}>
          <label style={styles.label}>Choose protected endpoint</label>
          <select
            value={endpoint}
            onChange={(e) => setEndpoint(e.target.value)}
            style={styles.select}
          >
            <option value="weather">weather</option>
            <option value="quote">quote</option>
            <option value="stats">stats</option>
          </select>
        </div>

        <div style={styles.actions}>
          <button style={styles.button} onClick={payAndUseApi}>
            Pay and Use API
          </button>

          <button style={styles.secondaryButton} onClick={loadConfig}>
            Refresh Config
          </button>
        </div>

        <div style={styles.output}>
          <strong>Status</strong>
          <pre style={styles.pre}>{status}</pre>
        </div>

        <div style={styles.output}>
          <strong>Protected Response</strong>
          <pre style={styles.pre}>{result}</pre>
        </div>
      </div>
    </div>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    background: "#0f172a",
    color: "white",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    fontFamily: "Arial, sans-serif"
  },
  card: {
    width: 760,
    maxWidth: "100%",
    background: "#111827",
    borderRadius: 20,
    padding: 28,
    boxShadow: "0 18px 50px rgba(0,0,0,0.35)"
  },
  title: {
    margin: 0,
    fontSize: 34
  },
  subtitle: {
    color: "#cbd5e1",
    marginBottom: 20
  },
  infoBox: {
    background: "#1e293b",
    padding: 16,
    borderRadius: 12,
    display: "grid",
    gap: 8,
    marginBottom: 16,
    wordBreak: "break-all"
  },
  section: {
    marginTop: 14,
    marginBottom: 18
  },
  label: {
    display: "block",
    marginBottom: 8
  },
  select: {
    width: "100%",
    padding: 12,
    borderRadius: 10,
    border: "1px solid #334155",
    background: "#0f172a",
    color: "white"
  },
  actions: {
    display: "flex",
    gap: 12,
    flexWrap: "wrap"
  },
  button: {
    background: "#7c3aed",
    color: "white",
    border: "none",
    padding: "12px 18px",
    borderRadius: 10,
    cursor: "pointer",
    fontWeight: "bold"
  },
  secondaryButton: {
    background: "#334155",
    color: "white",
    border: "none",
    padding: "12px 18px",
    borderRadius: 10,
    cursor: "pointer"
  },
  output: {
    marginTop: 18,
    background: "#020617",
    padding: 16,
    borderRadius: 12
  },
  pre: {
    whiteSpace: "pre-wrap",
    wordBreak: "break-word",
    margin: "10px 0 0 0",
    color: "#cbd5e1"
  }
};