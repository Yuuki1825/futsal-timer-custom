import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { MatchProvider } from './state/MatchContext';
import './styles.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MatchProvider>
      <App />
    </MatchProvider>
  </StrictMode>
);
