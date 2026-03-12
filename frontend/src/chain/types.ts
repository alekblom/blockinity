export type ChainId = 'solana' | 'sui';

export interface ChainWalletInfo {
  name: string;
  icon: string;
  detected: boolean;
  chain: ChainId;
}
