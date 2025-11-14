// src/components/WalletGenerator.jsx
import React, { useState, useEffect } from "react";
import { Wallet } from "ethers";
import QRCodeLib from "qrcode";
import { encryptForStorage, decryptFromStorage } from "../lib/cryptoStorage";

export default function WalletGenerator({ wallet: parentWallet, onWalletChange }) {
  // local UI states (use parent wallet if provided)
  const [wallet, setWallet] = useState(parentWallet || null);
  const [showMnemonic, setShowMnemonic] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [qrText, setQrText] = useState("");
  const [amountForQr, setAmountForQr] = useState("");

  // If parent wallet changed externally, sync local state
  useEffect(() => {
    if (parentWallet && (!wallet || parentWallet.address !== wallet.address)) {
      setWallet(parentWallet);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [parentWallet]);

  // notify parent whenever local wallet changes
  useEffect(() => {
    onWalletChange?.(wallet || null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wallet]);

  // Create a new wallet
  const createWallet = () => {
    const w = Wallet.createRandom();
    const obj = {
      address: w.address,
      privateKey: w.privateKey,
      mnemonic: w.mnemonic.phrase,
    };
    setWallet(obj);
    setShowMnemonic(false);
  };

  // Load encrypted wallet
  const loadEncrypted = async () => {
    const stored = localStorage.getItem("wallet_encrypted");
    if (!stored) return alert("No encrypted wallet found in localStorage.");
    const pw = prompt("Enter password to decrypt wallet:");
    if (!pw) return;
    try {
      const obj = JSON.parse(stored);
      const decrypted = await decryptFromStorage(obj, pw);
      setWallet(decrypted);
      alert("Loaded wallet from encrypted storage.");
    } catch (e) {
      console.error(e);
      alert("Failed to decrypt saved wallet.");
    }
  };

  // Save encrypted
  const saveEncrypted = async () => {
    if (!wallet) return alert("No wallet to save.");
    const pw = prompt("Enter a password to encrypt this wallet:");
    if (!pw) return;
    const payload = await encryptForStorage(wallet, pw);
    localStorage.setItem("wallet_encrypted", JSON.stringify(payload));
    alert("Wallet saved encrypted in localStorage.");
  };

  // QR generation (payment URI)
  useEffect(() => {
    if (!wallet?.address) {
      setQrDataUrl("");
      setQrText("");
      return;
    }
    let uri = `ethereum:${wallet.address}`;
    if (amountForQr && !isNaN(Number(amountForQr)) && Number(amountForQr) > 0) {
      uri += `?value=${amountForQr}`;
    }
    QRCodeLib.toDataURL(uri, { width: 180, margin: 2 })
      .then((url) => {
        setQrDataUrl(url);
        setQrText(uri);
      })
      .catch(() => {
        setQrDataUrl("");
        setQrText(wallet.address);
      });
  }, [wallet?.address, amountForQr]);

  return (
    <div className="card fade-in">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h2 style={{ margin: 0 }}>Wallet</h2>
        <div style={{ display: "flex", gap: 8 }}>
          <button className="btn" onClick={createWallet}>Generate Wallet</button>
          <button className="btn secondary" onClick={saveEncrypted} disabled={!wallet}>Save Encrypted</button>
          <button className="btn secondary" onClick={loadEncrypted}>Load Encrypted</button>
        </div>
      </div>

      {!wallet && <div style={{ marginTop: 12 }} className="small-muted">Generate or load a wallet to get started.</div>}

      {wallet && (
        <>
          <div style={{ marginTop: 12 }} className="card" >
            <div className="kv">
              <div className="key">Address:</div>
              <div className="val">{wallet.address}</div>
            </div>

            <div className="kv">
              <div className="key">Private Key:</div>
              <div className="val" style={{ wordBreak: "break-all" }}>{wallet.privateKey}</div>
            </div>

            <div className="kv" style={{ alignItems: "center" }}>
              <div className="key">Mnemonic:</div>
              <div>
                <button className="btn secondary" onClick={() => setShowMnemonic(!showMnemonic)}>
                  {showMnemonic ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            {showMnemonic && <div className="mnemonic-box" style={{ marginTop: 8 }}>{wallet.mnemonic}</div>}
          </div>

          <div style={{ marginTop: 16 }}>
            <h3 className="h2">Payment QR</h3>
            <div className="qr-box" style={{ flexDirection: "column" }}>
              {qrDataUrl ? (
                <>
                  <img src={qrDataUrl} alt="QR" style={{ width: 160, borderRadius: 8 }} />
                  <div style={{ marginTop: 8, color: "#9aa8bd", fontSize: 12, wordBreak: "break-all", textAlign: "center" }}>{qrText}</div>
                </>
              ) : (
                <div className="small-muted">(QR not available)</div>
              )}

              <input className="input" placeholder="Optional amount (ETH), e.g. 0.01"
                value={amountForQr} onChange={(e) => setAmountForQr(e.target.value)} style={{ width: 220, marginTop: 12 }} />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
