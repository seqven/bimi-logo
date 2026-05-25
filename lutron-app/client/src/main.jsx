import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';
import { WsProvider } from './hooks/WsContext';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <WsProvider>
      <App />
    </WsProvider>
  </StrictMode>,
);
