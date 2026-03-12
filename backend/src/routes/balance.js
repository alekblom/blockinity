const express = require('express');
const config = require('../config');
const { apiKeyAuth } = require('../middleware/apiKeyAuth');

const router = express.Router();

const VALID_CHAINS = ['sui', 'solana', 'ethereum', 'polygon', 'base'];

// 5-min in-memory cache
const cache = new Map();
const CACHE_TTL = 5 * 60 * 1000;

function getCached(key) {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.ts > CACHE_TTL) {
    cache.delete(key);
    return null;
  }
  return entry.data;
}

function setCache(key, data) {
  cache.set(key, { data, ts: Date.now() });
}

// GET /v1/balance/:chain/:address
// GET /v1/balance/:chain/:address/:token
router.get('/:chain/:address/:token?', apiKeyAuth, async (req, res) => {
  const { chain, address, token } = req.params;

  if (!VALID_CHAINS.includes(chain)) {
    return res.status(400).json({
      error: { message: `Invalid chain "${chain}". Must be one of: ${VALID_CHAINS.join(', ')}`, code: 'INVALID_CHAIN' },
    });
  }

  if (!address) {
    return res.status(400).json({
      error: { message: 'Address is required.', code: 'MISSING_ADDRESS' },
    });
  }

  const cacheKey = `bal:${chain}:${address}:${token || 'native'}`;
  const cached = getCached(cacheKey);
  if (cached !== null) {
    return res.json(cached);
  }

  try {
    let balance;

    if (chain === 'sui') {
      balance = await getSuiBalance(address, token);
    } else if (chain === 'solana') {
      balance = await getSolanaBalance(address, token);
    } else {
      balance = await getEvmBalance(chain, address, token);
    }

    const result = { balance, chain, address, token: token || null };
    setCache(cacheKey, result);
    res.json(result);
  } catch (err) {
    console.error(`[BALANCE] ${chain}/${address} error:`, err.message);
    res.status(502).json({
      error: { message: 'Chain RPC error.', code: 'RPC_ERROR', detail: err.message },
    });
  }
});

// --- Chain-specific balance logic ---

async function getSuiBalance(address, token) {
  const { SuiClient } = require('@mysten/sui/client');
  const client = new SuiClient({ url: config.sui.rpcUrl });
  const coinType = token || '0x2::sui::SUI';

  const { totalBalance } = await client.getBalance({ owner: address, coinType });
  return Number(totalBalance) / 1e9;
}

async function getSolanaBalance(address, token) {
  const { Connection, PublicKey } = require('@solana/web3.js');
  const conn = new Connection(config.solana.rpcUrl, 'confirmed');
  const pubKey = new PublicKey(address);

  if (!token) {
    const lamports = await conn.getBalance(pubKey);
    return lamports / 1e9;
  }

  // SPL token
  const mintPubKey = new PublicKey(token);
  const accounts = await conn.getParsedTokenAccountsByOwner(pubKey, { mint: mintPubKey });
  let balance = 0;
  for (const acct of accounts.value) {
    const info = acct.account.data.parsed?.info;
    if (info) balance += Number(info.tokenAmount?.uiAmount || 0);
  }
  return balance;
}

async function getEvmBalance(chain, address, token) {
  const { ethers } = require('ethers');
  const rpcUrl = config[chain].rpcUrl;
  const provider = new ethers.JsonRpcProvider(rpcUrl);

  if (!token) {
    const wei = await provider.getBalance(address);
    return Number(ethers.formatEther(wei));
  }

  // ERC-20
  const erc20Abi = [
    'function balanceOf(address) view returns (uint256)',
    'function decimals() view returns (uint8)',
  ];
  const contract = new ethers.Contract(token, erc20Abi, provider);
  const [raw, decimals] = await Promise.all([contract.balanceOf(address), contract.decimals()]);
  return Number(ethers.formatUnits(raw, decimals));
}

module.exports = router;
