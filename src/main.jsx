import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// Self-hosted fonts (no requests to Google). Each file is split into small
// pieces by unicode-range, so the browser only downloads the glyphs it needs.
import '@fontsource/nunito/600.css';
import '@fontsource/nunito/700.css';
import '@fontsource/nunito/800.css';
import '@fontsource/zen-maru-gothic/500.css';
import '@fontsource/zen-maru-gothic/700.css';
import '@fontsource/zen-maru-gothic/900.css';
import './styles/index.css';
import './styles/states.css';
import './styles/motion.css';
import App from './App.jsx';
import { AppGuard } from './components/States.jsx';
import { startAccount } from './utils/account.js';
import { startReports } from './utils/report.js';
import { startUpdates } from './utils/update.js';

startReports();
startAccount();
startUpdates();

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AppGuard>
      <App />
    </AppGuard>
  </StrictMode>
);
