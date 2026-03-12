import { navigate } from '../router';
import { ICON_SHIELD, ICON_SHIELD_CHECK, ICON_GLOBE, ICON_USER, ICON_CHECK, LOGO_HERO_SVG } from '../icons';

export function renderLanding(outlet: HTMLElement): void {
  outlet.innerHTML = `
    <div class="landing">
      <section class="hero">
        <div class="hero-content">
          <div class="hero-logo">${LOGO_HERO_SVG}</div>
          <div class="hero-badge">
            <span class="dot"></span>
            Multi-chain: Sui, Solana, Ethereum, Polygon, Base
          </div>
          <h1>Web3 Identity, <span class="text-gradient">Verified</span></h1>
          <p class="hero-subtitle">
            Prove social metrics, website traffic, and account ownership on-chain.
            Gated access for referral programs, DAOs, and token launches.
          </p>
          <div class="hero-actions">
            <button class="btn-primary" id="hero-cta">Get Verified</button>
            <button class="btn-secondary" id="hero-verify">Verify a Wallet</button>
          </div>
        </div>
      </section>

      <section class="features">
        <h2>Credential Types</h2>
        <div class="features-grid">
          <div class="feature-card">
            <div class="feature-icon">${ICON_SHIELD}</div>
            <h3>Wallet Ownership</h3>
            <p>Baseline proof that you control a wallet address on any supported chain. Instant, automatic on connect.</p>
          </div>
          <div class="feature-card">
            <div class="feature-icon">${ICON_USER}</div>
            <h3>Social Metrics</h3>
            <p>Prove X follower count, GitHub activity, Discord membership, and more via OAuth verification.</p>
          </div>
          <div class="feature-card">
            <div class="feature-icon">${ICON_GLOBE}</div>
            <h3>Website Traffic</h3>
            <p>Verify your website's monthly visitors. Perfect for content creators and publishers.</p>
          </div>
        </div>
      </section>

      <section class="how-it-works">
        <h2>How It Works</h2>
        <div class="steps">
          <div class="step">
            <div class="step-number">1</div>
            <h3>Connect Wallet</h3>
            <p>Link your wallet (Sui, Solana, Ethereum, Polygon, or Base) to establish your on-chain identity.</p>
          </div>
          <div class="step">
            <div class="step-number">2</div>
            <h3>Verify Credentials</h3>
            <p>Link social accounts via OAuth. Our backend verifies claims against live APIs.</p>
          </div>
          <div class="step">
            <div class="step-number">3</div>
            <h3>Get Attested</h3>
            <p>Verified credentials become on-chain attestation PDAs that other programs can check.</p>
          </div>
        </div>
      </section>

      <section class="use-cases">
        <h2>Use Cases</h2>
        <div class="use-cases-grid">
          <div class="use-case-card">
            <div class="use-case-icon">${ICON_SHIELD_CHECK}</div>
            <h3>Gated Referral Programs</h3>
            <p>Only accept affiliates who meet criteria: 10k+ X followers, established websites, active GitHub profiles. Integrates with <a href="https://blockral.com">Blockral</a>.</p>
          </div>
          <div class="use-case-card">
            <div class="use-case-icon">${ICON_USER}</div>
            <h3>DAO Membership</h3>
            <p>Gate governance participation on verified identity. Prevent sybil attacks with credential requirements.</p>
          </div>
          <div class="use-case-card">
            <div class="use-case-icon">${ICON_GLOBE}</div>
            <h3>Token Launch Allowlists</h3>
            <p>Build allowlists based on verifiable credentials instead of manual spreadsheets and Discord roles.</p>
          </div>
        </div>
      </section>

      <section class="pricing">
        <div class="pricing-card">
          <div class="pricing-amount text-gradient">Free & Open Source</div>
          <div class="pricing-label">Self-host or use blockinity.com</div>
          <div class="pricing-features">
            <div class="pricing-feature">
              <span class="pricing-check">${ICON_CHECK}</span>
              <span>Wallet ownership proof (instant)</span>
            </div>
            <div class="pricing-feature">
              <span class="pricing-check">${ICON_CHECK}</span>
              <span>Social account verification (X, GitHub, Discord)</span>
            </div>
            <div class="pricing-feature">
              <span class="pricing-check">${ICON_CHECK}</span>
              <span>Website traffic verification</span>
            </div>
            <div class="pricing-feature">
              <span class="pricing-check">${ICON_CHECK}</span>
              <span>On-chain attestation PDAs</span>
            </div>
            <div class="pricing-feature">
              <span class="pricing-check">${ICON_CHECK}</span>
              <span>Blockral integration for gated referral programs</span>
            </div>
          </div>
          <button class="btn-primary" id="pricing-cta" style="width: 100%">
            Get Started
          </button>
        </div>
      </section>

      <footer class="footer">
        <p>Blockinity &mdash; Multi-chain identity &mdash; A <a href="https://buidlings.com">Buidlings</a> product</p>
      </footer>
    </div>
  `;

  const handleCta = () => {
    const BA = (window as any).BuidlingsAuth;
    if (typeof BA !== 'undefined' && !BA.isLoggedIn()) {
      BA.login();
      const handler = () => {
        if (typeof BA !== 'undefined' && BA.isLoggedIn()) {
          window.removeEventListener('focus', handler);
          navigate('/dashboard');
        }
      };
      window.addEventListener('focus', handler);
    } else {
      navigate('/dashboard');
    }
  };

  outlet.querySelector('#hero-cta')?.addEventListener('click', handleCta);
  outlet.querySelector('#pricing-cta')?.addEventListener('click', handleCta);
  outlet.querySelector('#hero-verify')?.addEventListener('click', () => {
    navigate('/verify');
  });
}
