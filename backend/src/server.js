require('dotenv').config();
const express = require('express');
const config = require('./config');
const healthRoutes = require('./routes/health');
const balanceRoutes = require('./routes/balance');
const credentialRoutes = require('./routes/credentials');

const app = express();

// Health (public, no auth)
app.use('/health', healthRoutes);

// API routes (JSON body, apiKeyAuth applied per-route)
app.use('/v1/balance', express.json(), balanceRoutes);
app.use('/v1/credentials', express.json(), credentialRoutes);

// Error handler
app.use((err, req, res, next) => {
  console.error('[ERROR]', err.message);
  res.status(500).json({ error: { message: 'Internal server error.', code: 'INTERNAL' } });
});

app.listen(config.port, () => {
  console.log(`Blockinity API on port ${config.port}`);
  console.log(`  API key required: ${config.requireApiKey}`);
  console.log(`  Chains: sui, solana, ethereum, polygon, base`);
  console.log(`  Sui package: ${config.sui.packageId || '(not set)'}`);
});
