import React, { useState } from "react";
import { Wallet } from "ethers";
import QRCode from "qrcode.react";

export default function WalletGenerator() {
  const [wallet, setWallet] = useState(null);
  const [showMnemonic, setShowMnemonic] = useState(false);

  const createWallet = () => {
    const w = Wallet.createRandom();
    setWallet({
      address: w.address,
      mnemonic: w.mnemonic.phrase,
      privateKey: w.privateKey,
    });
    setShowMnemonic(false);
  };

  return (
    <div style={{ maxWidth: 820, margin: "0 auto", padding: 20 }}>
      <h2>Local Wallet Generator (Demo)</h2>

      <button
        onClick={createWallet}
        style={{ padding: "8px 12px", marginBottom: 20 }}
      >
        Generate New Wallet
      </button>

      {!wallet && <div>No wallet generated yet.</div>}

      {wallet && (
        <>
          <div style={{ marginBottom: 20 }}>
            <strong>Address:</strong>
            <div style={{ wordBreak: "break-all" }}>{wallet.address}</div>
          </div>

          <div style={{ marginBottom: 20 }}>
            <strong>Private Key:</strong>
            <div style={{ wordBreak: "break-all" }}>{wallet.privateKey}</div>
          </div>

          <div style={{ marginBottom: 20 }}>
            <strong>Mnemonic:</strong>
            <button
              onClick={() => setShowMnemonic(!showMnemonic)}
              style={{ marginLeft: 10, padding: "5px 10px" }}
            >
              {showMnemonic ? "Hide" : "Show"}
            </button>

            {showMnemonic && (
              <div
                style={{
                  marginTop: 10,
                  background: "#fff4f0",
                  padding: 10,
                  borderRadius: 5,
                  wordBreak: "break-all",
                }}
              >
                {wallet.mnemonic}
              </div>
            )}
          </div>

          <div style={{ marginBottom: 20 }}>
            <strong>QR Code (Address):</strong>
            <div style={{ marginTop: 10 }}>
              <QRCode value={wallet.address} />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
