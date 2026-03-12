export type CredentialType =
  | 'wallet_ownership'
  | 'x_followers'
  | 'x_account_age'
  | 'github_repos'
  | 'github_contributions'
  | 'website_traffic'
  | 'discord_member'
  | 'manual_review';

export type CredentialStatus = 'pending' | 'verified' | 'rejected' | 'expired';

export interface Credential {
  id: string;
  wallet: string;
  type: CredentialType;
  status: CredentialStatus;
  threshold: number | null;
  value: number | null;
  verifiedAt: number | null;
  expiresAt: number | null;
  metadata: Record<string, string>;
}

export interface CredentialTypeInfo {
  type: CredentialType;
  name: string;
  description: string;
  category: 'social' | 'web' | 'identity';
  icon: string;
  requiresOAuth: boolean;
  oauthProvider: string | null;
  thresholdLabel: string | null;
  autoVerify: boolean;
}

export type { ChainId } from './chain/types';

export interface AppState {
  wallet: {
    chain: import('./chain/types').ChainId;
    connected: boolean;
    publicKey: string | null;
    walletName: string | null;
    balance: number | null;
  };
  credentials: {
    list: Credential[];
    loading: boolean;
  };
}
