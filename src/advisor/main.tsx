import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../styles/cvi.css';
import './advisor.css';
import { AdvisorApp } from './AdvisorApp';

createRoot(document.getElementById('advisor-root')!).render(
  <StrictMode>
    <AdvisorApp />
  </StrictMode>
);
