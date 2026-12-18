import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { AppProvider } from './context';
import App from './App';
import './admin.css';

createRoot(document.getElementById('admin-root')).render(
  <StrictMode>
    <BrowserRouter basename="/admin">
      <AppProvider>
        <App />
      </AppProvider>
    </BrowserRouter>
  </StrictMode>,
);
