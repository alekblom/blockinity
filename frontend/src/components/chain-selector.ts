import { store } from '../state';
import { getActiveChain, setActiveChain } from '../chain/manager';
import type { ChainId } from '../chain/types';

export function createChainSelector(): HTMLElement {
  const wrapper = document.createElement('div');
  wrapper.className = 'chain-selector';

  function render(): void {
    const active = getActiveChain();
    wrapper.innerHTML = `
      <button class="chain-pill chain-pill-${active}" id="chain-toggle">
        <span class="chain-pill-icon">${active === 'solana' ? '◎' : '◆'}</span>
        <span class="chain-pill-name">${active === 'solana' ? 'Solana' : 'Sui'}</span>
        <span class="chain-pill-arrow">▾</span>
      </button>
      <div class="chain-dropdown" id="chain-dropdown" style="display: none">
        <button class="chain-option ${active === 'solana' ? 'active' : ''}" data-chain="solana">
          <span>◎</span> Solana
        </button>
        <button class="chain-option ${active === 'sui' ? 'active' : ''}" data-chain="sui">
          <span>◆</span> Sui
        </button>
      </div>
    `;

    const toggle = wrapper.querySelector('#chain-toggle')!;
    const dropdown = wrapper.querySelector('#chain-dropdown') as HTMLElement;

    toggle.addEventListener('click', (e) => {
      e.stopPropagation();
      dropdown.style.display = dropdown.style.display === 'none' ? 'block' : 'none';
    });

    wrapper.querySelectorAll('.chain-option').forEach(btn => {
      btn.addEventListener('click', () => {
        const chain = (btn as HTMLElement).dataset.chain as ChainId;
        dropdown.style.display = 'none';
        setActiveChain(chain);
      });
    });

    document.addEventListener('click', () => {
      dropdown.style.display = 'none';
    }, { once: true });
  }

  render();
  store.subscribe('wallet', () => render());

  return wrapper;
}
