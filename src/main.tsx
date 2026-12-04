import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { UpdateAvailableBanner } from './components/UpdateAvailableBanner.tsx';
import { initPwaUpdateRegistration } from './lib/pwaUpdates.ts';
import './index.css';

initPwaUpdateRegistration();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
      <UpdateAvailableBanner />
    </ErrorBoundary>
  </StrictMode>
);
