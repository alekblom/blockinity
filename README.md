# Blockinity

Multi-chain Web3 identity and credential verification. Prove wallet ownership, social metrics, and website traffic with on-chain attestations on Sui, Solana, Ethereum, Polygon, and Base.

## How It Works

1. **Connect wallet** — Link your wallet on any supported chain to establish your on-chain identity
2. **Verify credentials** — Link social accounts via OAuth. The backend verifies claims against live APIs
3. **Get attested** — Verified credentials become on-chain attestation objects that other programs can check

## Architecture

```
blockinity.com/
├── backend/        Node.js/Express API (port 3003)
├── frontend/       Vite + TypeScript SPA
├── contracts/sui/  Move smart contract (credential attestations)
├── contract/       Anchor/Solana program (legacy)
└── public/         Built frontend assets
```

## Backend API

Authentication via `X-Blockinity-Key: blk_live_...` header.

| Endpoint | Description |
|---|---|
| `GET /health` | Service status and chain configuration |
| `GET /v1/balance/:chain/:address` | Native balance query (5-min cache) |
| `GET /v1/balance/:chain/:address/:token` | Token balance (ERC-20, SPL, Sui Coin) |
| `GET /v1/credentials/:address` | Verified credentials for a wallet |

### Supported Chains

| Chain | Balance | Credentials |
|---|---|---|
| Sui | Native + Coin objects | On-chain `Credential` NFTs |
| Solana | SOL + SPL tokens | Coming soon |
| Ethereum | ETH + ERC-20 | Coming soon |
| Polygon | MATIC + ERC-20 | Coming soon |
| Base | ETH + ERC-20 | Coming soon |

## Credential Types

| Type | Method |
|---|---|
| Wallet ownership | Automatic on connect |
| X (Twitter) followers | OAuth verification |
| GitHub repos & contributions | OAuth verification |
| Discord membership | OAuth verification |
| Website traffic | Third-party API verification |
| Manual review | Admin-issued |

## Sui Smart Contract

The Move contract at `contracts/sui/` handles on-chain attestations:

- `Credential` objects owned by the verified wallet
- `IssuerCap` capability for authorized issuers
- Entry functions: `verify_wallet_ownership()`, `issue_credential()`, `revoke_credential()`
- Status tracking: verified (0) or revoked (1)
- Expiration support (0 = never expires)

## Setup

### Backend

```bash
cd backend
cp .env.example .env  # configure RPC URLs and SUI_PACKAGE_ID
npm install
npm start             # runs on port 3003
```

### Frontend

```bash
cd frontend
npm install
npm run dev           # Vite dev server on port 3001
npm run build         # production build to ../public/
```

## Use Cases

- **Gated referral programs** — Only accept affiliates who meet criteria (10k+ followers, active GitHub). Integrates with [Blockral](https://blockral.com)
- **Pricing** — $1.00 per wallet verification on blockinity.com, free to self-host
- **DAO membership** — Gate governance on verified identity. Prevent sybil attacks with credential requirements
- **Token launch allowlists** — Build allowlists based on verifiable credentials instead of manual spreadsheets
- **Forum access** — Token-gated forums on [Discussier](https://discussier.com) using Blockinity credentials

## License

MIT
