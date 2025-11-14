// src/App.jsx
import React, { useState } from "react";
import "./App.css";
import WalletGenerator from "./components/WalletGenerator";
import SendFlow from "./components/SendFlow";

export default function App() {
  // central wallet state (shared between generator and send flow)
  const [wallet, setWallet] = useState(null);
  const [showSend, setShowSend] = useState(false);

  return (
    <div className="app-container">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
        <h1>Crypto Wallet for Newbies — Demo</h1>
        <div style={{ display: "flex", gap: 8 }}>
          <button className="btn" onClick={() => setShowSend(true)} disabled={!wallet}>
            Send Crypto
          </button>
          <button className="btn secondary" onClick={() => window.location.reload()}>
            Refresh
          </button>
        </div>
      </div>

      {!showSend ? (
        <>
          <WalletGenerator wallet={wallet} onWalletChange={setWallet} />
        </>
      ) : (
        <SendFlow wallet={wallet} onClose={() => setShowSend(false)} />
      )}
    </div>
  );
}
