import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App.tsx'
import { PortalConfigProvider } from './context/PortalConfigContext'
import { SutzResourcesProvider } from './context/SutzResourcesContext'
import { CartProvider } from './context/CartContext'
import { AuthProvider } from './context/AuthContext'
import { SutzAccessProvider } from './context/SutzAccessContext'

import ErrorBoundary from './components/ErrorBoundary'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <BrowserRouter>
        <PortalConfigProvider>
          <AuthProvider>
            <SutzAccessProvider>
              <SutzResourcesProvider>
                <CartProvider>
                  <App />
                </CartProvider>
              </SutzResourcesProvider>
            </SutzAccessProvider>
          </AuthProvider>
        </PortalConfigProvider>
      </BrowserRouter>
    </ErrorBoundary>
  </StrictMode>,
)
