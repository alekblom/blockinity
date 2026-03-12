import { store } from '../state';
import { $ } from '../utils/dom';
import { truncateAddress, formatDate } from '../utils/format';
import { createCopyButton } from '../components/copy-button';
import { createCredentialCard } from '../components/credential-card';
import { CREDENTIAL_TYPES, getCredentialTypeInfo } from '../credential-types';
import { showToast } from '../components/toast';
import { ICON_SHIELD_CHECK } from '../icons';
import { getCredentials } from '../credential-storage';
import { verifyWalletOwnership } from '../verification/wallet-verify';
import type { Credential, CredentialType } from '../types';

export function renderDashboard(outlet: HTMLElement): (() => void) | void {
  outlet.innerHTML = `
    <div class="dashboard-page fade-in">
      <div class="dashboard-header">
        <h1>My Credentials</h1>
      </div>
      <div id="wallet-info"></div>
      <div id="dashboard-stats"></div>
      <div id="credentials-section"></div>
      <div id="add-credential-section"></div>
    </div>
  `;

  loadDashboard();
  const unsub = store.subscribe('wallet', loadDashboard);
  return () => unsub();

  function loadDashboard(): void {
    const walletInfoEl = $('#wallet-info', outlet)!;
    const statsEl = $('#dashboard-stats', outlet)!;
    const credentialsEl = $('#credentials-section', outlet)!;
    const addEl = $('#add-credential-section', outlet)!;

    const pubkey = store.getState().wallet.publicKey;
    if (!pubkey) {
      walletInfoEl.innerHTML = `
        <div class="dashboard-empty">
          <h2>Connect your wallet</h2>
          <p>Connect a wallet to view and manage your credentials.</p>
          <button class="btn-primary" id="dash-connect-wallet" style="margin-top:var(--space-4)">Connect Wallet</button>
        </div>
      `;
      $('#dash-connect-wallet', walletInfoEl)?.addEventListener('click', async () => {
        const { showWalletModal } = await import('../wallet/ui');
        showWalletModal();
      });
      statsEl.innerHTML = '';
      credentialsEl.innerHTML = '';
      addEl.innerHTML = '';
      return;
    }

    // Wallet info bar
    walletInfoEl.innerHTML = '';
    const addrSection = document.createElement('div');
    addrSection.className = 'wallet-address-section';
    addrSection.innerHTML = `
      <div class="wallet-address-icon">${ICON_SHIELD_CHECK}</div>
      <div>
        <div class="wallet-address-label">Connected Wallet</div>
        <code class="text-mono">${truncateAddress(pubkey, 8)}</code>
      </div>
    `;
    addrSection.appendChild(createCopyButton(pubkey));
    walletInfoEl.appendChild(addrSection);

    // Load credentials from persistent storage
    const credentials = getCredentials(pubkey);
    store.update('credentials', { list: credentials });

    const verified = credentials.filter(c => c.status === 'verified').length;
    const pending = credentials.filter(c => c.status === 'pending').length;

    // Stats
    statsEl.innerHTML = `
      <div class="dashboard-stats">
        <div class="stat-card">
          <div class="stat-label">Total Credentials</div>
          <div class="stat-value">${credentials.length}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Verified</div>
          <div class="stat-value">${verified}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Pending</div>
          <div class="stat-value">${pending}</div>
        </div>
      </div>
    `;

    // Credential cards
    if (credentials.length === 0) {
      credentialsEl.innerHTML = `
        <div class="dashboard-empty">
          <h2>No credentials yet</h2>
          <p>Add your first credential below to start building your on-chain identity.</p>
        </div>
      `;
    } else {
      credentialsEl.innerHTML = '<h2 class="section-title">Your Credentials</h2>';
      const grid = document.createElement('div');
      grid.className = 'dashboard-grid';
      credentials.forEach(cred => {
        grid.appendChild(createCredentialCard(cred));
      });
      credentialsEl.appendChild(grid);
    }

    // Add credential section
    const existingTypes = new Set(credentials.map(c => c.type));
    const availableTypes = CREDENTIAL_TYPES.filter(ct => !existingTypes.has(ct.type));

    addEl.innerHTML = '<h2 class="section-title">Add Credential</h2>';
    const addGrid = document.createElement('div');
    addGrid.className = 'add-credential-grid';

    availableTypes.forEach(ct => {
      const card = document.createElement('div');
      card.className = 'add-credential-card';
      card.innerHTML = `
        <div class="add-credential-icon">${ct.icon}</div>
        <div class="add-credential-info">
          <h3>${ct.name}</h3>
          <p>${ct.description}</p>
        </div>
      `;

      const btn = document.createElement('button');
      btn.className = 'btn-primary btn-sm';

      if (ct.type === 'wallet_ownership') {
        btn.textContent = 'Verify Wallet';
        btn.addEventListener('click', async () => {
          btn.disabled = true;
          btn.textContent = 'Signing...';
          try {
            await verifyWalletOwnership(pubkey);
            showToast('Wallet ownership verified!', 'success');
            loadDashboard();
          } catch (err: any) {
            showToast(err.message || 'Verification failed', 'error');
            btn.disabled = false;
            btn.textContent = 'Verify Wallet';
          }
        });
      } else if (ct.requiresOAuth) {
        btn.textContent = `Connect ${ct.oauthProvider}`;
        btn.addEventListener('click', () => {
          showToast(`${ct.oauthProvider} OAuth integration coming soon`, 'info');
        });
      } else if (ct.type === 'website_traffic') {
        btn.textContent = 'Submit Website';
        btn.addEventListener('click', () => {
          showToast('Website traffic verification coming soon', 'info');
        });
      } else if (ct.type === 'manual_review') {
        btn.textContent = 'Request Review';
        btn.addEventListener('click', () => {
          showToast('Manual review requests coming soon', 'info');
        });
      } else {
        btn.textContent = 'Verify';
        btn.addEventListener('click', () => {
          showToast('Verification coming soon', 'info');
        });
      }

      card.appendChild(btn);
      addGrid.appendChild(card);
    });

    addEl.appendChild(addGrid);
  }
}
