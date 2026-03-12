import { signMessage } from '../wallet/adapter';
import { signSuiMessage } from '../chain/sui';
import { getActiveChain } from '../chain/manager';
import { saveCredential } from '../credential-storage';
import type { Credential } from '../types';

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes).map(b => b.toString(16).padStart(2, '0')).join('');
}

export async function verifyWalletOwnership(wallet: string): Promise<Credential> {
  const timestamp = Date.now();
  const chain = getActiveChain();
  const message = `Blockinity: verify wallet ownership\nWallet: ${wallet}\nChain: ${chain}\nTimestamp: ${timestamp}`;
  const encoded = new TextEncoder().encode(message);

  let signature: Uint8Array;
  if (chain === 'sui') {
    signature = await signSuiMessage(encoded);
  } else {
    signature = await signMessage(encoded);
  }

  const credential: Credential = {
    id: `wallet_${wallet}_${timestamp}`,
    wallet,
    type: 'wallet_ownership',
    status: 'verified',
    threshold: null,
    value: null,
    verifiedAt: Math.floor(timestamp / 1000),
    expiresAt: null,
    metadata: {
      signature: bytesToHex(signature),
      message,
      chain,
    },
  };

  saveCredential(credential);
  return credential;
}
