import { Transaction } from '@mysten/sui/transactions';
import { SUI_PACKAGE_ID } from '../constants';
import { getSuiClient } from '../chain/sui';
import type { Credential, CredentialType } from '../types';

export function buildVerifyWalletOwnershipTx(): Transaction {
  const tx = new Transaction();
  tx.moveCall({
    target: `${SUI_PACKAGE_ID}::credentials::verify_wallet_ownership`,
    arguments: [tx.object('0x6')], // Clock object
  });
  return tx;
}

export function buildIssueCredentialTx(
  issuerCapId: string,
  wallet: string,
  credentialType: number,
  threshold: number,
  value: number,
  expiresAt: number,
): Transaction {
  const tx = new Transaction();
  tx.moveCall({
    target: `${SUI_PACKAGE_ID}::credentials::issue_credential`,
    arguments: [
      tx.object(issuerCapId),
      tx.pure.address(wallet),
      tx.pure.u8(credentialType),
      tx.pure.u64(threshold),
      tx.pure.u64(value),
      tx.pure.u64(expiresAt),
      tx.object('0x6'), // Clock object
    ],
  });
  return tx;
}

export function buildRevokeCredentialTx(
  issuerCapId: string,
  credentialId: string,
): Transaction {
  const tx = new Transaction();
  tx.moveCall({
    target: `${SUI_PACKAGE_ID}::credentials::revoke_credential`,
    arguments: [
      tx.object(issuerCapId),
      tx.object(credentialId),
    ],
  });
  return tx;
}

const CREDENTIAL_TYPE_MAP: Record<number, CredentialType> = {
  0: 'wallet_ownership',
  1: 'x_followers',
  2: 'x_account_age',
  3: 'github_repos',
  4: 'github_contributions',
  5: 'website_traffic',
  6: 'discord_member',
  7: 'manual_review',
};

export async function fetchCredentialsForWallet(wallet: string): Promise<Credential[]> {
  const client = getSuiClient();

  const events = await client.queryEvents({
    query: { MoveEventType: `${SUI_PACKAGE_ID}::credentials::CredentialCreated` },
    limit: 100,
  });

  const credEvents = events.data.filter((e: any) => (e.parsedJson as any).wallet === wallet);
  if (credEvents.length === 0) return [];

  const objectIds = credEvents.map((e: any) => (e.parsedJson as any).credential_id);
  const objects = await client.multiGetObjects({
    ids: objectIds,
    options: { showContent: true },
  });

  return objects
    .filter((obj: any) => obj.data?.content)
    .map((obj: any) => {
      const fields = obj.data.content.fields;
      const typeNum = Number(fields.credential_type);
      return {
        id: obj.data.objectId,
        wallet: fields.wallet,
        type: CREDENTIAL_TYPE_MAP[typeNum] || 'wallet_ownership',
        status: fields.status === 1 ? 'verified' : fields.status === 2 ? 'rejected' : fields.status === 3 ? 'expired' : 'pending',
        threshold: Number(fields.threshold) || null,
        value: Number(fields.value) || null,
        verifiedAt: Number(fields.verified_at) ? Number(fields.verified_at) / 1000 : null,
        expiresAt: Number(fields.expires_at) ? Number(fields.expires_at) / 1000 : null,
        metadata: {},
      } as Credential;
    });
}
