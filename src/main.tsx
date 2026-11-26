import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { App } from './App';
import { initPwaInstallPromptCapture } from './services/pwa/pwaService';

import './index.css';

// Слушатель ставим до первого рендера, чтобы не потерять beforeinstallprompt.
initPwaInstallPromptCapture();

const container = document.getElementById('root');

if (!container) {
  throw new Error('Не найден корневой контейнер #root');
}

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
