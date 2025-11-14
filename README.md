🚀 Crypto Wallet for Newbies

A beginner-friendly crypto wallet built using React + Vite + Ethers.js, featuring wallet creation, secure encrypted storage, QR code addresses, and real Sepolia testnet transactions (powered by Alchemy).

This project simulates the simplicity of modern mobile wallets — clean, fast, and easy for beginners.

🌟 Features
🔐 1. Create New Wallet

Generates a fresh Ethereum wallet (address, private key, mnemonic)

Uses ethers.Wallet.createRandom()

Shows QR code for easy receiving

Completely local — nothing is uploaded anywhere

💾 2. Load / Save Wallet (Encrypted)

AES-256-GCM encryption in browser

Password-protected wallet storage

Your private key never leaves your device

💸 3. Send Crypto (Sepolia Testnet)

A complete 4-step flow:

Enter recipient

Enter amount

Choose network fee

Confirm & Send

✔ Gas fee estimation
✔ Transaction confirmation
✔ Etherscan link for tracking

Powered by Alchemy RPC.

📱 4. Receive Crypto Screen

Shows your wallet address

QR Code

Copy-address button

🎨 5. Clean, Modern UI

Smooth transitions

Mobile-friendly

Card-based layout

🛠️ Technologies Used

React (Vite)

Ethers.js v6

Alchemy RPC

AES-256-GCM encryption

QRCode.js

LocalStorage Wallet Storage

WSL/Linux Environment

📦 Installation & Setup
1. Clone
git clone git@github.com:Akashmdshetty/crypto-wallet-newbies.git
cd crypto-wallet-newbies/frontend

2. Install
npm install

3. Add RPC Key

Create .env inside /frontend:

VITE_ALCHEMY_URL=https://eth-sepolia.g.alchemy.com/v2/YOUR_KEY_HERE

4. Run
npm run dev


Open: http://localhost:5173

🧪 Testnet Only (Safe)

Runs only on Sepolia testnet, so:

No real money

Safe to experiment

Perfect for practice
<img width="1919" height="795" alt="Screenshot 2025-11-14 210500" src="https://github.com/user-attachments/assets/5747760f-9be8-482f-a184-edcb8ef8ce9b" />
<img width="1841" height="767" alt="Screenshot 2025-11-14 210514" src="https://github.com/user-attachments/assets/ed25ad20-69a0-4964-aac6-f679caf68e37" />

