import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { AuthProvider } from './context/AuthContext';
import { AppearanceProvider } from './context/AppearanceContext';
import { SocketProvider } from './context/SocketContext';
import './styles/global.scss';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <AppearanceProvider>
          <SocketProvider>
            <App />
          </SocketProvider>
        </AppearanceProvider>
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);
