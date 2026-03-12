import { CREDENTIAL_TYPES } from '../credential-types';
import { navigate } from '../router';
import { store } from '../state';
import { showWalletModal } from '../wallet/ui';
import { showToast } from '../components/toast';

export function renderCredentials(outlet: HTMLElement): void {
  const categories = [
    { key: 'identity', label: 'Identity' },
    { key: 'social', label: 'Social' },
    { key: 'web', label: 'Web' },
  ];

  outlet.innerHTML = `
    <div class="credentials-page fade-in">
      <div class="credentials-header">
        <h1>Available Credentials</h1>
        <p class="text-muted">Browse credential types you can verify and add to your on-chain identity.</p>
      </div>
      <div id="credentials-list"></div>
    </div>
  `;

  const listEl = outlet.querySelector('#credentials-list')!;

  categories.forEach(({ key, label }) => {
    const types = CREDENTIAL_TYPES.filter(ct => ct.category === key);
    if (types.length === 0) return;

    const section = document.createElement('div');
    section.className = 'credentials-category';
    section.innerHTML = `<h2>${label}</h2>`;

    const grid = document.createElement('div');
    grid.className = 'credentials-grid';

    types.forEach(ct => {
      const card = document.createElement('div');
      card.className = 'credential-type-card';
      card.innerHTML = `
        <div class="credential-type-icon">${ct.icon}</div>
        <div class="credential-type-info">
          <h3>${ct.name}</h3>
          <p>${ct.description}</p>
          <div class="credential-type-meta">
            ${ct.requiresOAuth ? `<span class="badge badge-info">OAuth (${ct.oauthProvider})</span>` : ''}
            ${ct.autoVerify ? '<span class="badge badge-success">Auto-verify</span>' : '<span class="badge badge-warning">Manual</span>'}
          </div>
        </div>
        <button class="btn-primary btn-sm credential-type-cta">Get Credential</button>
      `;

      card.querySelector('.credential-type-cta')?.addEventListener('click', async () => {
        // Credit gate (skipped for self-hosted / open-source deployments)
        const BA = (window as any).BuidlingsAuth;
        if (typeof BA !== 'undefined') {
          if (!BA.isLoggedIn()) {
            showToast('Please sign in with your Buidlings account first', 'error');
            return;
          }

          const btn = card.querySelector('.credential-type-cta') as HTMLButtonElement;
          const origText = btn.textContent;
          btn.disabled = true;
          btn.textContent = 'Charging credits...';

          try {
            const deductResult = await BA.deduct('blockinity_verify');
            if (!deductResult.success) {
              showToast(`Insufficient credits. Need $1.00. Buy more at ${deductResult.buy_credits_url || 'alexiuz.com/credits'}`, 'error');
              btn.disabled = false;
              btn.textContent = origText;
              return;
            }
          } catch (err: any) {
            showToast(err.message || 'Credit deduction failed', 'error');
            btn.disabled = false;
            btn.textContent = origText;
            return;
          }

          btn.disabled = false;
          btn.textContent = origText;
        }

        if (store.getState().wallet.connected) {
          navigate('/dashboard');
        } else {
          showWalletModal();
          const unsub = store.subscribe('wallet', (state) => {
            if (state.wallet.connected) {
              unsub();
              navigate('/dashboard');
            }
          });
        }
      });

      grid.appendChild(card);
    });

    section.appendChild(grid);
    listEl.appendChild(section);
  });
}
