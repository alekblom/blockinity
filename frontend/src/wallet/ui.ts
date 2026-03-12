import { getAvailableWallets, connectWallet } from './adapter';
import { getSuiAvailableWallets, connectSuiWallet } from '../chain/sui';
import { getActiveChain, setActiveChain } from '../chain/manager';
import { $ } from '../utils/dom';
import { ICON_CLOSE } from '../icons';
import type { ChainId } from '../chain/types';

let modalEl: HTMLElement | null = null;

export function showWalletModal(): void {
  if (modalEl) return;

  modalEl = document.createElement('div');
  modalEl.className = 'modal-backdrop';

  renderModal(getActiveChain());

  document.body.appendChild(modalEl);

  modalEl.addEventListener('click', (e) => {
    if (e.target === modalEl) closeWalletModal();
  });
}

function renderModal(selectedChain: ChainId): void {
  if (!modalEl) return;

  const solanaWallets = getAvailableWallets().map(w => ({
    name: w.name,
    icon: w.icon,
    detected: w.detected,
    chain: 'solana' as const,
  }));
  const suiWallets = getSuiAvailableWallets();

  const wallets = selectedChain === 'solana' ? solanaWallets : suiWallets;

  modalEl.innerHTML = `
    <div class="modal-content">
      <div class="modal-header">
        <h2>Connect Wallet</h2>
        <button class="modal-close" id="wallet-modal-close">${ICON_CLOSE}</button>
      </div>
      <div class="wallet-chain-tabs">
        <button class="wallet-chain-tab ${selectedChain === 'solana' ? 'active' : ''}" data-chain="solana">
          <span>◎</span> Solana
        </button>
        <button class="wallet-chain-tab ${selectedChain === 'sui' ? 'active' : ''}" data-chain="sui">
          <span>◆</span> Sui
        </button>
      </div>
      <div class="wallet-list">
        ${wallets.length === 0 ? `
          <div class="wallet-empty">No ${selectedChain === 'sui' ? 'Sui' : 'Solana'} wallets detected</div>
        ` : wallets.map(w => `
          <button class="wallet-option" data-wallet="${w.name}" data-chain="${w.chain}">
            <div class="wallet-option-icon">
              ${w.icon ? `<img src="${w.icon}" alt="${w.name}" />` : `<span class="wallet-option-icon-placeholder">${w.name[0]}</span>`}
            </div>
            <div>
              <div class="wallet-option-name">${w.name}</div>
              <div class="wallet-option-status ${w.detected ? 'wallet-option-detected' : ''}">
                ${w.detected ? 'Detected' : 'Not installed'}
              </div>
            </div>
          </button>
        `).join('')}
      </div>
    </div>
  `;

  $('#wallet-modal-close', modalEl)?.addEventListener('click', closeWalletModal);

  modalEl.querySelectorAll('.wallet-chain-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      const chain = (tab as HTMLElement).dataset.chain as ChainId;
      setActiveChain(chain);
      renderModal(chain);
    });
  });

  modalEl.querySelectorAll('.wallet-option').forEach(btn => {
    btn.addEventListener('click', async () => {
      const name = (btn as HTMLElement).dataset.wallet!;
      const chain = (btn as HTMLElement).dataset.chain as ChainId;
      closeWalletModal();
      if (chain === 'sui') {
        await connectSuiWallet(name);
      } else {
        await connectWallet(name);
      }
    });
  });
}

export function closeWalletModal(): void {
  if (modalEl) {
    modalEl.remove();
    modalEl = null;
  }
}
