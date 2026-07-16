import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Sidebar } from './Sidebar';
import sidebarStyles from './content.css?inline';

const HOST_ID = 'wa-crm-root';

function mount() {
  if (document.getElementById(HOST_ID)) return;

  const host = document.createElement('div');
  host.id = HOST_ID;
  document.body.appendChild(host);

  // Shadow DOM keeps our styles isolated from WhatsApp Web's global CSS.
  const shadow = host.attachShadow({ mode: 'open' });

  const style = document.createElement('style');
  style.textContent = sidebarStyles;
  shadow.appendChild(style);

  const container = document.createElement('div');
  container.className = 'wa-crm-app';
  shadow.appendChild(container);

  createRoot(container).render(
    <StrictMode>
      <Sidebar />
    </StrictMode>,
  );
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', mount, { once: true });
} else {
  mount();
}
