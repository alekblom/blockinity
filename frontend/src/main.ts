import './styles/fonts.css';
import './styles/variables.css';
import './styles/reset.css';
import './styles/components.css';
import './styles/nav.css';
import './styles/wallet.css';
import './styles/landing.css';
import './styles/dashboard.css';
import './styles/credentials.css';
import './styles/verify.css';

import { initRouter, registerRoute, updateActiveNav } from './router';
import { initChains } from './chain/manager';
import { createNav } from './components/nav';
import { renderLanding } from './views/landing';
import { renderDashboard } from './views/dashboard';
import { renderCredentials } from './views/credentials';
import { renderVerify } from './views/verify';

function bootstrap(): void {
  const app = document.getElementById('app')!;

  // Navigation
  app.appendChild(createNav());

  // Route outlet
  const outlet = document.createElement('main');
  outlet.id = 'route-outlet';
  app.appendChild(outlet);

  // Initialize wallet adapters for all chains
  initChains();

  // Register routes
  registerRoute('/', renderLanding);
  registerRoute('/credentials', renderCredentials);
  registerRoute('/dashboard', renderDashboard, true);
  registerRoute('/verify', renderVerify);

  // Start router
  initRouter(outlet);
  updateActiveNav();
}

document.addEventListener('DOMContentLoaded', bootstrap);
