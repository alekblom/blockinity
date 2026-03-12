// Re-exports from wallet/adapter for chain-abstraction symmetry
export {
  initWallet as initSolanaWallet,
  getAvailableWallets as getSolanaAvailableWallets,
  connectWallet as connectSolanaWallet,
  disconnectWallet as disconnectSolanaWallet,
  signAndSendTransaction,
  signMessage,
  refreshBalance as refreshSolanaBalance,
  getConnection,
  getActiveAdapter,
} from '../wallet/adapter';
