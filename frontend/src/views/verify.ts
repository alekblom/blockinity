import { $ } from '../utils/dom';
import { truncateAddress, formatDate } from '../utils/format';
import { createCopyButton } from '../components/copy-button';
import { getCredentialTypeInfo } from '../credential-types';
import { showToast } from '../components/toast';
import { getCredentials } from '../credential-storage';
import { getActiveChain, getExplorerUrl } from '../chain/manager';
import type { Credential } from '../types';

export function renderVerify(outlet: HTMLElement): void {
  const chain = getActiveChain();
  const chainName = chain === 'sui' ? 'Sui' : 'Solana';

  outlet.innerHTML = `
    <div class="verify-page fade-in">
      <div class="verify-header">
        <h1>Verify a Wallet</h1>
        <p class="text-muted">Look up on-chain credentials for any ${chainName} wallet address.</p>
      </div>

      <div class="verify-search">
        <div class="verify-input-wrapper">
          <input type="text" class="input input-mono" id="verify-address" placeholder="Enter wallet address..." />
          <button class="btn-primary" id="verify-btn">Verify</button>
        </div>
      </div>

      <div id="verify-results"></div>
    </div>
  `;

  const addressInput = $('#verify-address', outlet) as HTMLInputElement;
  const resultsEl = $('#verify-results', outlet)!;

  $('#verify-btn', outlet)?.addEventListener('click', () => {
    const address = addressInput.value.trim();
    if (!address) {
      showToast('Enter a wallet address', 'error');
      return;
    }

    if (chain === 'sui') {
      if (!address.startsWith('0x') || address.length < 10) {
        showToast('Invalid Sui address', 'error');
        return;
      }
    } else {
      if (address.length < 32 || address.length > 44) {
        showToast('Invalid Solana address', 'error');
        return;
      }
    }

    performLookup(address);
  });

  addressInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      $('#verify-btn', outlet)?.click();
    }
  });

  function performLookup(address: string): void {
    resultsEl.innerHTML = `
      <div class="verify-loading">
        <div class="spinner" style="margin: 0 auto var(--space-4)"></div>
        <p class="text-muted">Looking up credentials...</p>
      </div>
    `;

    // Query persisted credentials (localStorage now, on-chain later)
    // For Sui, could also query on-chain via fetchCredentialsForWallet
    setTimeout(() => {
      const credentials = getCredentials(address);
      renderResults(address, credentials);
    }, 800);
  }

  function renderResults(address: string, credentials: Credential[]): void {
    const explorerUrl = getExplorerUrl();
    const addrHeader = document.createElement('div');
    addrHeader.className = 'verify-result-header';
    addrHeader.innerHTML = `
      <div class="verify-result-wallet">
        <span class="text-muted">Wallet:</span>
        <code class="text-mono">${truncateAddress(address, 8)}</code>
      </div>
    `;
    addrHeader.querySelector('.verify-result-wallet')!.appendChild(createCopyButton(address));

    const explorerLink = document.createElement('a');
    explorerLink.href = chain === 'sui'
      ? `${explorerUrl}/account/${address}`
      : `${explorerUrl}/address/${address}?cluster=devnet`;
    explorerLink.target = '_blank';
    explorerLink.className = 'btn-secondary btn-sm';
    explorerLink.textContent = 'Explorer';
    addrHeader.appendChild(explorerLink);

    resultsEl.innerHTML = '';
    resultsEl.appendChild(addrHeader);

    if (credentials.length === 0) {
      resultsEl.innerHTML += `
        <div class="verify-empty">
          <h3>No credentials found</h3>
          <p class="text-muted">This wallet has no verified credentials on blockinity.com</p>
        </div>
      `;
      return;
    }

    const summary = document.createElement('div');
    summary.className = 'verify-summary';
    summary.innerHTML = `<span class="badge badge-success">${credentials.length} credential${credentials.length !== 1 ? 's' : ''} found</span>`;
    resultsEl.appendChild(summary);

    const grid = document.createElement('div');
    grid.className = 'verify-grid';

    credentials.forEach(cred => {
      const typeInfo = getCredentialTypeInfo(cred.type);
      const card = document.createElement('div');
      card.className = 'verify-credential-card';

      const statusClass = cred.status === 'verified' ? 'badge-success'
        : cred.status === 'pending' ? 'badge-warning'
        : 'badge-error';

      card.innerHTML = `
        <div class="verify-credential-header">
          <div class="verify-credential-icon">${typeInfo?.icon || ''}</div>
          <div>
            <div class="verify-credential-name">${typeInfo?.name || cred.type}</div>
            <span class="badge ${statusClass}">${cred.status}</span>
          </div>
        </div>
        <div class="verify-credential-details">
          ${cred.value !== null ? `
            <div class="verify-credential-stat">
              <span class="text-muted">${typeInfo?.thresholdLabel || 'Value'}:</span>
              <strong>${cred.value.toLocaleString()}</strong>
              ${cred.threshold !== null ? `<span class="text-muted">(min: ${cred.threshold.toLocaleString()})</span>` : ''}
            </div>
          ` : ''}
          ${cred.verifiedAt ? `
            <div class="verify-credential-stat">
              <span class="text-muted">Verified:</span>
              <span>${formatDate(cred.verifiedAt)}</span>
            </div>
          ` : ''}
          ${cred.expiresAt ? `
            <div class="verify-credential-stat">
              <span class="text-muted">Expires:</span>
              <span>${formatDate(cred.expiresAt)}</span>
            </div>
          ` : ''}
        </div>
      `;

      grid.appendChild(card);
    });

    resultsEl.appendChild(grid);
  }
}
