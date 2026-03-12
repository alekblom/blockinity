const config = require('../config');
const { hashApiKey, findKeyByHash, updateKeyLastUsed } = require('../auth/apikeys');

function apiKeyAuth(req, res, next) {
  if (!config.requireApiKey) {
    req.blkKeyId = null;
    return next();
  }

  let rawKey = req.headers['x-blockinity-key'];
  if (!rawKey) {
    const authHeader = req.headers['authorization'];
    if (authHeader && authHeader.startsWith('Bearer blk_live_')) {
      rawKey = authHeader.substring(7);
    }
  }

  if (!rawKey) {
    return res.status(401).json({
      error: {
        message: 'Missing API key. Provide X-Blockinity-Key header or Authorization: Bearer blk_live_...',
        code: 'MISSING_API_KEY',
      },
    });
  }

  if (!rawKey.startsWith('blk_live_')) {
    return res.status(401).json({
      error: { message: 'Invalid API key format.', code: 'INVALID_API_KEY' },
    });
  }

  const keyHash = hashApiKey(rawKey);
  const keyRecord = findKeyByHash(keyHash);

  if (!keyRecord) {
    return res.status(401).json({
      error: { message: 'Invalid API key.', code: 'INVALID_API_KEY' },
    });
  }

  req.blkKeyId = keyRecord.id;
  updateKeyLastUsed(keyRecord.id);

  next();
}

module.exports = { apiKeyAuth };
