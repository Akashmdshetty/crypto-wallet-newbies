// src/components/SendFlow.jsx — hardened + logging version
import React, { useEffect, useMemo, useState } from "react";
import { ethers } from "ethers";

/**
 * Hardened SendFlow with console logs for debugging.
 * Shows helpful messages if wallet or provider missing.
 */

const FEE_OPTIONS = [
  { id: "slow", label: "Slow", note: "~30 min" },
  { id: "standard", label: "Standard", note: "~5 min" },
  { id: "fast", label: "Fast", note: "~1 min" },
];

export default function SendFlow({ wallet, onClose }) {
  // internal state
  const [step, setStep] = useState(1);
  const [to, setTo] = useState("");
  const [amount, setAmount] = useState("");
  const [selectedFee, setSelectedFee] = useState("standard");
  const [sending, setSending] = useState(false);
  const [txHash, setTxHash] = useState("");

  const [estimating, setEstimating] = useState(false);
  const [feeEst, setFeeEst] = useState(null);
  const [estError, setEstError] = useState(null);

  // provider (memoized)
  const RPC = import.meta.env.VITE_ALCHEMY_URL;
  const provider = useMemo(() => {
    if (!RPC) return null;
    try {
      console.log("[SendFlow] Creating provider with RPC:", RPC.slice(0, 60) + "...");
      return new ethers.JsonRpcProvider(RPC);
    } catch (e) {
      console.error("[SendFlow] provider creation failed", e);
      return null;
    }
  }, [RPC]);

  // quick guards & info
  useEffect(() => {
    console.log("[SendFlow] mounted - wallet present?", !!wallet, "RPC present?", !!RPC);
    return () => console.log("[SendFlow] unmounting");
  }, [wallet, RPC]);

  // reset when wallet or onClose changes
  useEffect(() => {
    console.log("[SendFlow] resetting internal state (wallet or onClose changed)");
    setStep(1);
    setTo("");
    setAmount("");
    setSelectedFee("standard");
    setSending(false);
    setTxHash("");
    setFeeEst(null);
    setEstimating(false);
    setEstError(null);
  }, [wallet, onClose]);

  const numericAmount = Number(amount || 0);

  // helpers
  const isValidAddress = (a) => {
    try {
      return ethers.isAddress(a);
    } catch {
      return false;
    }
  };

  // fee estimation function with logging and retries
  async function estimateFee(feeId) {
    console.log("[SendFlow] estimateFee start", { feeId, to, amount });
    setEstimating(true);
    setEstError(null);
    setFeeEst(null);

    if (!provider) {
      setEstError("Provider not configured");
      setEstimating(false);
      console.warn("[SendFlow] provider missing");
      return;
    }
    if (!wallet?.address) {
      setEstError("Wallet missing");
      setEstimating(false);
      console.warn("[SendFlow] wallet missing");
      return;
    }
    if (!isValidAddress(to)) {
      setEstError("Invalid recipient address");
      setEstimating(false);
      return;
    }
    if (!amount || isNaN(Number(amount)) || Number(amount) <= 0) {
      setEstError("Invalid amount");
      setEstimating(false);
      return;
    }

    try {
      const value = ethers.parseEther(amount.toString()); // bigint
      console.log("[SendFlow] parsed value (wei):", value.toString().slice(0, 40) + "...");
      const estGas = await provider.estimateGas({ from: wallet.address, to, value });
      console.log("[SendFlow] estimated gas:", estGas.toString());

      const feeData = await provider.getFeeData();
      console.log("[SendFlow] feeData:", {
        gasPrice: feeData.gasPrice?.toString ? feeData.gasPrice.toString() : feeData.gasPrice,
        maxFeePerGas: feeData.maxFeePerGas?.toString ? feeData.maxFeePerGas.toString() : feeData.maxFeePerGas,
        maxPriorityFeePerGas: feeData.maxPriorityFeePerGas?.toString ? feeData.maxPriorityFeePerGas.toString() : feeData.maxPriorityFeePerGas,
      });

      // choose numbers (fallbacks)
      let maxFee = feeData.maxFeePerGas ?? feeData.gasPrice ?? ethers.parseUnits("10", "gwei");
      let maxPriority = feeData.maxPriorityFeePerGas ?? ethers.parseUnits("1", "gwei");

      // coerce to BigInt if not already
      try { maxFee = BigInt(maxFee); } catch { maxFee = BigInt(maxFee.toString()); }
      try { maxPriority = BigInt(maxPriority); } catch { maxPriority = BigInt(maxPriority.toString()); }

      if (feeId === "slow") maxFee = (maxFee * 80n) / 100n;
      if (feeId === "fast") maxFee = (maxFee * 140n) / 100n;

      const estFeeWei = BigInt(estGas) * BigInt(maxFee);
      const estimatedFeeETH = Number(ethers.formatEther(estFeeWei));
      const result = {
        gasLimit: estGas.toString(),
        maxFeePerGas: maxFee.toString(),
        maxPriorityFeePerGas: maxPriority.toString(),
        estimatedFeeETH,
      };
      console.log("[SendFlow] feeEst result:", result);
      setFeeEst(result);
      setEstError(null);
    } catch (err) {
      console.error("[SendFlow] estimateFee failed:", err);
      setFeeEst(null);
      setEstError("Estimation failed: " + (err?.message || err));
    } finally {
      setEstimating(false);
    }
  }

  // auto-estimate when entering step 3
  useEffect(() => {
    if (step === 3) {
      console.log("[SendFlow] Entered step 3 -> estimating for", selectedFee);
      estimateFee(selectedFee);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  // re-estimate when fee selection changes and we're on step 3
  useEffect(() => {
    if (step === 3) {
      console.log("[SendFlow] fee selection changed -> re-estimate", selectedFee);
      estimateFee(selectedFee);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedFee]);

  // navigation
  function next() {
    if (step === 1) {
      if (!isValidAddress(to)) return alert("Enter a valid recipient address.");
      setStep(2);
      return;
    }
    if (step === 2) {
      if (!amount || isNaN(Number(amount)) || Number(amount) <= 0) return alert("Enter a valid amount.");
      setStep(3); // estimation triggered by effect
      return;
    }
    if (step === 3) {
      if (!feeEst) return alert("Fee not ready yet.");
      setStep(4);
      return;
    }
  }
  function back() {
    if (step > 1) setStep(step - 1);
  }

  // send tx
  async function confirmAndSend() {
    console.log("[SendFlow] confirmAndSend start", { to, amount, feeEst });
    if (!wallet || !provider) return alert("Wallet or provider missing.");
    if (!isValidAddress(to)) return alert("Invalid recipient address.");
    if (!amount || isNaN(Number(amount)) || Number(amount) <= 0) return alert("Invalid amount.");
    if (!feeEst) return alert("Fee estimate missing.");

    if (!confirm(`Send ${amount} ETH to ${to} on Sepolia?`)) return;

    setSending(true);
    setTxHash("");
    try {
      const signer = new ethers.Wallet(wallet.privateKey, provider);

      const txRequest = {
        to,
        value: ethers.parseEther(amount.toString()),
        gasLimit: feeEst?.gasLimit ? BigInt(feeEst.gasLimit) : undefined,
        maxFeePerGas: feeEst?.maxFeePerGas ? BigInt(feeEst.maxFeePerGas) : undefined,
        maxPriorityFeePerGas: feeEst?.maxPriorityFeePerGas ? BigInt(feeEst.maxPriorityFeePerGas) : undefined,
      };

      console.log("[SendFlow] sending txRequest:", {
        to: txRequest.to,
        value: txRequest.value.toString(),
        gasLimit: txRequest.gasLimit?.toString?.(),
      });

      const tx = await signer.sendTransaction(txRequest);
      console.log("[SendFlow] tx sent:", tx.hash);
      setTxHash(tx.hash);

      // wait for 1 confirmation
      await provider.waitForTransaction(tx.hash, 1);
      alert("Transaction confirmed: " + tx.hash);

      // reset input state but keep txHash shown
      setSending(false);
      setStep(1);
      setTo("");
      setAmount("");
      setSelectedFee("standard");
      setFeeEst(null);
      setEstError(null);
    } catch (err) {
      console.error("[SendFlow] send failed:", err);
      alert("Send failed: " + (err?.message || err));
      setSending(false);
    }
  }

  // close/reset
  function handleClose() {
    console.log("[SendFlow] handleClose called");
    setStep(1);
    setTo("");
    setAmount("");
    setSelectedFee("standard");
    setSending(false);
    setTxHash("");
    setFeeEst(null);
    setEstimating(false);
    setEstError(null);
    onClose?.();
  }

  // UI when wallet or provider missing
  if (!wallet) {
    return (
      <div className="card fade-in">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h2 style={{ margin: 0 }}>Send Crypto</h2>
          <button className="btn secondary" onClick={handleClose}>Close</button>
        </div>
        <div style={{ marginTop: 12 }} className="small-muted">
          No wallet loaded. Generate or load a wallet first.
        </div>
      </div>
    );
  }

  if (!provider) {
    return (
      <div className="card fade-in">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h2 style={{ margin: 0 }}>Send Crypto</h2>
          <button className="btn secondary" onClick={handleClose}>Close</button>
        </div>
        <div style={{ marginTop: 12 }} className="small-muted">
          Provider not configured. Make sure <code>VITE_ALCHEMY_URL</code> is set in <code>.env</code> and restart dev server.
        </div>
      </div>
    );
  }

  // small formatting helper
  const fmt = (n) => (isNaN(n) ? "-" : Number(n).toFixed(8));

  return (
    <div style={{ maxWidth: 820, margin: "0 auto" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
        <button onClick={handleClose} style={{ background: "transparent", color: "#0f172a", border: "none", fontSize: 20, cursor: "pointer" }}>
          ←
        </button>
        <div>
          <div style={{ fontWeight: 700, fontSize: 18 }}>Send Crypto</div>
          <div style={{ fontSize: 12, color: "#6b7280" }}>Step {step} of 4</div>
        </div>
      </div>

      <div className="send-progress" style={{ marginBottom: 18 }}>
        {[1, 2, 3, 4].map((s) => (
          <div key={s} className={`prog-step ${s <= step ? "prog-active" : ""}`} />
        ))}
      </div>

      <div className="card" style={{ padding: 20 }}>
        {step === 1 && (
          <>
            <h2 style={{ marginBottom: 12 }}>Enter Recipient</h2>
            <input value={to} onChange={(e) => setTo(e.target.value.trim())} placeholder="0x..." className="input" />
            <div style={{ marginTop: 12, display: "flex", gap: 8 }}>
              <button onClick={next} className="btn">Next</button>
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <h2 style={{ marginBottom: 12 }}>Enter Amount (ETH)</h2>
            <input value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0.001" className="input" />
            <div style={{ marginTop: 12, display: "flex", gap: 8 }}>
              <button onClick={back} className="btn secondary">Back</button>
              <button onClick={next} className="btn">Next</button>
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <h2 style={{ marginBottom: 12 }}>Select Network Fee</h2>
            <div style={{ marginBottom: 8 }}>
              {estimating ? "Estimating fee..." : estError ? `Error: ${estError}` : "Choose a fee option"}
            </div>

            <div style={{ display: "grid", gap: 10 }}>
              {FEE_OPTIONS.map((f) => {
                const active = f.id === selectedFee;
                return (
                  <div
                    key={f.id}
                    onClick={() => setSelectedFee(f.id)}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      padding: 12,
                      borderRadius: 8,
                      border: active ? "2px solid #0ea5e9" : "1px solid rgba(0,0,0,0.06)",
                      background: active ? "rgba(14,165,233,0.08)" : "transparent",
                      cursor: "pointer",
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 600 }}>{f.label}</div>
                      <div style={{ color: "#6b7280", fontSize: 13 }}>{f.note}</div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <div style={{ fontWeight: 700 }}>{feeEst ? `${fmt(feeEst.estimatedFeeETH)} ETH` : "—"}</div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div style={{ marginTop: 12, display: "flex", gap: 8 }}>
              <button onClick={back} className="btn secondary">Back</button>
              <button onClick={() => (feeEst ? setStep(4) : alert("Fee not ready"))} className="btn">Next</button>
            </div>
          </>
        )}

        {step === 4 && (
          <>
            <h2 style={{ marginBottom: 12 }}>Review & Confirm</h2>

            <div className="card" style={{ padding: 12, marginBottom: 12 }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <div>To</div>
                <div style={{ fontWeight: 700 }}>{to}</div>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <div>Amount</div>
                <div style={{ fontWeight: 700 }}>{fmt(Number(amount))} ETH</div>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <div>Estimated Fee</div>
                <div style={{ fontWeight: 700 }}>{feeEst ? `${fmt(feeEst.estimatedFeeETH)} ETH` : "—"}</div>
              </div>
              <hr style={{ margin: "12px 0", borderTop: "1px dashed #e5e7eb" }} />
              <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 800 }}>
                <div>Total</div>
                <div>{feeEst ? (Number(amount) + feeEst.estimatedFeeETH).toFixed(8) : "—"} ETH</div>
              </div>
            </div>

            <div style={{ display: "flex", gap: 8 }}>
              <button onClick={back} className="btn secondary">Back</button>
              <button onClick={confirmAndSend} className="btn" disabled={sending}>{sending ? "Sending..." : "Send Now"}</button>
            </div>

            {txHash && (
              <div style={{ marginTop: 12 }} className="card">
                <div style={{ fontWeight: 700 }}>Transaction submitted</div>
                <div style={{ marginTop: 6 }}>
                  <a target="_blank" rel="noreferrer" href={`https://sepolia.etherscan.io/tx/${txHash}`}>{txHash}</a>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
