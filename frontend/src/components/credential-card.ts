import type { Credential, CredentialStatus } from '../types';
import { getCredentialTypeInfo } from '../credential-types';
import { truncateAddress, formatDate } from '../utils/format';

const STATUS_CONFIG: Record<CredentialStatus, { label: string; badge: string }> = {
  pending: { label: 'Pending', badge: 'badge-warning' },
  verified: { label: 'Verified', badge: 'badge-success' },
  rejected: { label: 'Rejected', badge: 'badge-error' },
  expired: { label: 'Expired', badge: 'badge-warning' },
};

export function createCredentialCard(
  credential: Credential,
  actions?: { onRevoke?: () => void },
): HTMLElement {
  const card = document.createElement('div');
  card.className = 'credential-card';

  const typeInfo = getCredentialTypeInfo(credential.type);
  const status = STATUS_CONFIG[credential.status];

  card.innerHTML = `
    <div class="credential-card-header">
      <div class="credential-card-icon">${typeInfo?.icon || ''}</div>
      <div class="credential-card-title">
        <span class="credential-card-name">${typeInfo?.name || credential.type}</span>
        <span class="badge ${status.badge}">${status.label}</span>
      </div>
    </div>
    <div class="credential-card-body">
      ${credential.value !== null && typeInfo?.thresholdLabel ? `
        <div class="credential-card-stat">
          <span class="credential-card-stat-label">${typeInfo.thresholdLabel}</span>
          <span class="credential-card-stat-value">${credential.threshold?.toLocaleString() || 'Any'}</span>
        </div>
        <div class="credential-card-stat">
          <span class="credential-card-stat-label">Verified Value</span>
          <span class="credential-card-stat-value">${credential.value.toLocaleString()}</span>
        </div>
      ` : ''}
      <div class="credential-card-stat">
        <span class="credential-card-stat-label">Wallet</span>
        <span class="credential-card-stat-value text-mono">${truncateAddress(credential.wallet, 6)}</span>
      </div>
      ${credential.verifiedAt ? `
        <div class="credential-card-stat">
          <span class="credential-card-stat-label">Verified</span>
          <span class="credential-card-stat-value">${formatDate(credential.verifiedAt)}</span>
        </div>
      ` : ''}
      ${credential.expiresAt ? `
        <div class="credential-card-stat">
          <span class="credential-card-stat-label">Expires</span>
          <span class="credential-card-stat-value">${formatDate(credential.expiresAt)}</span>
        </div>
      ` : ''}
    </div>
    <div class="credential-card-actions">
      ${actions?.onRevoke ? '<button class="btn-secondary btn-sm revoke-action">Revoke</button>' : ''}
    </div>
  `;

  if (actions?.onRevoke) {
    card.querySelector('.revoke-action')?.addEventListener('click', actions.onRevoke);
  }

  return card;
}
