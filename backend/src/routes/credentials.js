const express = require('express');
const config = require('../config');
const { apiKeyAuth } = require('../middleware/apiKeyAuth');

const router = express.Router();

const CREDENTIAL_TYPES = {
  0: 'wallet_ownership',
  1: 'x_followers',
  2: 'x_account_age',
  3: 'github_repos',
  4: 'github_contributions',
  5: 'website_traffic',
  6: 'discord_member',
  7: 'manual_review',
};

const CREDENTIAL_LABELS = {
  wallet_ownership: 'Wallet Ownership',
  x_followers: 'X Followers',
  x_account_age: 'X Account Age',
  github_repos: 'GitHub Repos',
  github_contributions: 'GitHub Contributions',
  website_traffic: 'Website Traffic',
  discord_member: 'Discord Member',
  manual_review: 'Manual Review',
};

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

// GET /v1/credentials/:address
router.get('/:address', apiKeyAuth, async (req, res) => {
  const { address } = req.params;

  if (!address) {
    return res.status(400).json({
      error: { message: 'Address is required.', code: 'MISSING_ADDRESS' },
    });
  }

  if (!config.sui.packageId) {
    return res.json({ credentials: [], credentialTypes: CREDENTIAL_TYPES, credentialLabels: CREDENTIAL_LABELS });
  }

  const cacheKey = `creds:${address}`;
  const cached = getCached(cacheKey);
  if (cached !== null) {
    return res.json(cached);
  }

  try {
    const { SuiClient } = require('@mysten/sui/client');
    const client = new SuiClient({ url: config.sui.rpcUrl });
    const structType = `${config.sui.packageId}::credentials::Credential`;

    const { data } = await client.getOwnedObjects({
      owner: address,
      filter: { StructType: structType },
      options: { showContent: true },
    });

    const credentials = (data || [])
      .filter(obj => obj.data?.content?.fields)
      .map(obj => {
        const f = obj.data.content.fields;
        const typeNum = Number(f.credential_type);
        return {
          id: obj.data.objectId,
          wallet: f.wallet,
          type: typeNum,
          typeName: CREDENTIAL_TYPES[typeNum] || `unknown_${typeNum}`,
          typeLabel: CREDENTIAL_LABELS[CREDENTIAL_TYPES[typeNum]] || `Unknown (${typeNum})`,
          status: Number(f.status),
          threshold: Number(f.threshold),
          value: Number(f.value),
          verifiedAt: Number(f.verified_at),
          expiresAt: Number(f.expires_at),
        };
      })
      .filter(c => c.status === 0); // only verified

    const result = { credentials, credentialTypes: CREDENTIAL_TYPES, credentialLabels: CREDENTIAL_LABELS };
    setCache(cacheKey, result);
    res.json(result);
  } catch (err) {
    console.error('[CREDENTIALS] error:', err.message);
    res.status(502).json({
      error: { message: 'Sui RPC error.', code: 'RPC_ERROR', detail: err.message },
    });
  }
});

module.exports = router;
