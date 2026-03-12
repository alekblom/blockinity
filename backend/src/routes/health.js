const express = require('express');
const config = require('../config');

const router = express.Router();

router.get('/', (req, res) => {
  res.json({
    status: 'ok',
    service: 'blockinity',
    chains: {
      sui: { configured: !!config.sui.rpcUrl, packageId: !!config.sui.packageId },
      solana: { configured: !!config.solana.rpcUrl },
      ethereum: { configured: !!config.ethereum.rpcUrl },
      polygon: { configured: !!config.polygon.rpcUrl },
      base: { configured: !!config.base.rpcUrl },
    },
  });
});

module.exports = router;
