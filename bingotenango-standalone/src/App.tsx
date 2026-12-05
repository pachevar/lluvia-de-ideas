import React, { Suspense } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import AdminLogin from './components/admin/AdminLogin';

const BingoHub = React.lazy(() => import('./components/games/BingoHub'));
const BingoCardView = React.lazy(() => import('./components/games/BingoCardView'));
const BingoBoletos = React.lazy(() => import('./pages/BingoBoletos'));
const BingoBoletosConfirmacion = React.lazy(() => import('./pages/BingoBoletosConfirmacion'));
const AdminBingoTab = React.lazy(() => import('./components/admin/AdminBingoTab'));

function PageLoader() {
  return (
    <div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#f8fafc', fontSize: '1.1rem', fontWeight: 700 }}>
      Cargando Bingotenango...
    </div>
  );
}

function AdminPanelShell() {
  const { user, isAdmin, loading, logout } = useAuth();
  const navigate = useNavigate();

  if (loading) {
    return <PageLoader />;
  }

  if (!user) {
    return <AdminLogin onBackToLobby={() => navigate('/juegos/bingo')} />;
  }

  if (!isAdmin) {
    return (
      <div className="admin-login-container">
        <div className="admin-login-card card-glass">
          <h2>Acceso Restringido</h2>
          <p style={{ margin: '12px 0 20px', color: 'var(--text-muted)' }}>
            Tu cuenta ({user.email}) no tiene permisos de administrador para gestionar Bingotenango.
          </p>
          <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
            <button className="btn btn-secondary btn-sm" onClick={() => navigate('/juegos/bingo')}>
              Ir a Sala
            </button>
            <button className="btn btn-danger btn-sm" onClick={() => logout()}>
              Cerrar Sesión
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="standalone-admin-wrapper">
      <header className="standalone-admin-topbar">
        <div className="standalone-admin-brand">
          <img src="/bingotenango-logo.svg" alt="Bingotenango" style={{ height: '38px' }} />
          <div>
            <strong>Gerencia Bingotenango</strong>
            <span>{user.email}</span>
          </div>
        </div>
        <div className="standalone-admin-actions">
          <button className="btn btn-secondary btn-sm" onClick={() => navigate('/juegos/bingo')}>
            🎲 Sala Pública
          </button>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate('/juegos/bingo/boletos')}>
            🎟️ Taquilla
          </button>
          <button className="btn btn-danger btn-sm" onClick={() => logout()}>
            Cerrar Sesión
          </button>
        </div>
      </header>
      <main className="standalone-admin-content">
        <Suspense fallback={<PageLoader />}>
          <AdminBingoTab />
        </Suspense>
      </main>
    </div>
  );
}

export default function App() {
  const location = useLocation();
  const isAdminRoute =
    location.pathname === '/admin' ||
    location.pathname.startsWith('/admin/') ||
    location.pathname === '/gerencia' ||
    location.pathname.startsWith('/gerencia/');

  if (isAdminRoute) {
    return <AdminPanelShell />;
  }

  return (
    <div className="app-container boletos-view-full">
      <main className="main-content">
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/" element={<BingoHub />} />
            <Route path="/juegos/bingo" element={<BingoHub />} />
            <Route path="/bingo" element={<BingoHub />} />
            <Route path="/juegos/bingo/boletos" element={<BingoBoletos />} />
            <Route path="/bingo/boletos" element={<BingoBoletos />} />
            <Route path="/boletos" element={<BingoBoletos />} />
            <Route path="/juegos/bingo/boletos/confirmacion" element={<BingoBoletosConfirmacion />} />
            <Route path="/bingo/boletos/confirmacion" element={<BingoBoletosConfirmacion />} />
            <Route path="/boletos/confirmacion" element={<BingoBoletosConfirmacion />} />
            <Route path="/juegos/bingo/carton/:cartonId" element={<BingoCardView />} />
            <Route path="/bingo/carton/:cartonId" element={<BingoCardView />} />
            <Route path="/carton/:cartonId" element={<BingoCardView />} />
            <Route path="*" element={<Navigate to="/juegos/bingo" replace />} />
          </Routes>
        </Suspense>
      </main>
    </div>
  );
}
