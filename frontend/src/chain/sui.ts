import { getWallets } from '@wallet-standard/core';
import type { Wallet, WalletWithFeatures } from '@wallet-standard/core';
import { SuiClient } from '@mysten/sui/client';
import { store } from '../state';
import { SUI_RPC_URL } from '../constants';
import { showToast } from '../components/toast';
import type { ChainWalletInfo } from './types';

let suiClient: SuiClient | null = null;
let activeSuiWallet: Wallet | null = null;
let activeSuiAccount: any = null;

export function getSuiClient(): SuiClient {
  if (!suiClient) {
    suiClient = new SuiClient({ url: SUI_RPC_URL });
  }
  return suiClient;
}

export function initSuiWallet(): void {
  // Wallet-standard auto-discovers installed wallets
}

export function getSuiAvailableWallets(): ChainWalletInfo[] {
  try {
    const { get } = getWallets();
    const allWallets = get();
    return allWallets
      .filter(w => {
        const chains = (w as any).chains || [];
        return chains.some((c: string) => c.startsWith('sui:'));
      })
      .map(w => ({
        name: w.name,
        icon: (w as any).icon || '',
        detected: true,
        chain: 'sui' as const,
      }));
  } catch {
    return [];
  }
}

export async function connectSuiWallet(name: string): Promise<void> {
  try {
    const { get } = getWallets();
    const wallet = get().find(w => w.name === name);
    if (!wallet) {
      showToast('Sui wallet not found', 'error');
      return;
    }

    const connectFeature = (wallet as any).features?.['standard:connect'];
    if (!connectFeature) {
      showToast('Wallet does not support connect', 'error');
      return;
    }

    const result = await connectFeature.connect();
    const accounts = result.accounts || [];
    if (accounts.length === 0) {
      showToast('No accounts found', 'error');
      return;
    }

    activeSuiWallet = wallet;
    activeSuiAccount = accounts[0];

    store.update('wallet', {
      chain: 'sui',
      connected: true,
      publicKey: activeSuiAccount.address,
      walletName: wallet.name,
    });

    await refreshSuiBalance();
    showToast(`Connected to ${wallet.name}`, 'success');
  } catch (err: any) {
    showToast(err.message || 'Failed to connect Sui wallet', 'error');
  }
}

export async function disconnectSuiWallet(): Promise<void> {
  if (activeSuiWallet) {
    const disconnectFeature = (activeSuiWallet as any).features?.['standard:disconnect'];
    if (disconnectFeature) {
      try { await disconnectFeature.disconnect(); } catch {}
    }
  }
  activeSuiWallet = null;
  activeSuiAccount = null;
  store.update('wallet', {
    connected: false,
    publicKey: null,
    walletName: null,
    balance: null,
  });
}

export async function refreshSuiBalance(): Promise<void> {
  const address = store.getState().wallet.publicKey;
  if (!address) return;

  try {
    const client = getSuiClient();
    const balance = await client.getBalance({ owner: address });
    store.update('wallet', { balance: Number(balance.totalBalance) / 1e9 });
  } catch {}
}

export async function signAndSendSuiTransaction(tx: any): Promise<any> {
  if (!activeSuiWallet || !activeSuiAccount) {
    throw new Error('No Sui wallet connected');
  }

  const signFeature = (activeSuiWallet as any).features?.['sui:signAndExecuteTransaction'];
  if (!signFeature) {
    throw new Error('Wallet does not support signAndExecuteTransaction');
  }

  const result = await signFeature.signAndExecuteTransaction({
    transaction: tx,
    account: activeSuiAccount,
    chain: 'sui:testnet',
  });

  return result;
}

export async function signSuiMessage(message: Uint8Array): Promise<Uint8Array> {
  if (!activeSuiWallet || !activeSuiAccount) {
    throw new Error('No Sui wallet connected');
  }

  const signFeature = (activeSuiWallet as any).features?.['sui:signPersonalMessage'];
  if (!signFeature) {
    throw new Error('Wallet does not support message signing');
  }

  const result = await signFeature.signPersonalMessage({
    message,
    account: activeSuiAccount,
  });

  return new Uint8Array(result.signature);
}
