import type { ChainId } from './types';
import { store } from '../state';
import { initWallet, disconnectWallet } from '../wallet/adapter';
import { initSuiWallet, disconnectSuiWallet } from './sui';

const CHAIN_STORAGE_KEY = 'activeChain';

export function getActiveChain(): ChainId {
  return store.getState().wallet.chain;
}

export function setActiveChain(chain: ChainId): void {
  const current = getActiveChain();
  if (current === chain) return;

  if (store.getState().wallet.connected) {
    if (current === 'solana') {
      disconnectWallet();
    } else {
      disconnectSuiWallet();
    }
  }

  store.update('wallet', {
    chain,
    connected: false,
    publicKey: null,
    walletName: null,
    balance: null,
  });

  localStorage.setItem(CHAIN_STORAGE_KEY, chain);
}

export function initChains(): void {
  const saved = localStorage.getItem(CHAIN_STORAGE_KEY) as ChainId | null;
  if (saved === 'sui' || saved === 'solana') {
    store.update('wallet', { chain: saved });
  }

  initWallet();
  initSuiWallet();
}

export function getNativeToken(): string {
  return getActiveChain() === 'sui' ? 'SUI' : 'SOL';
}

export function getNativeExplorerUrl(): string {
  if (getActiveChain() === 'sui') {
    return 'https://suiscan.xyz/testnet';
  }
  return 'https://explorer.solana.com';
}

export const getExplorerUrl = getNativeExplorerUrl;
