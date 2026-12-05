import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';

interface AdminLoginProps {
  onBackToLobby: () => void;
}

export default function AdminLogin({ onBackToLobby }: AdminLoginProps) {
  const { login, resetPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [resetMessage, setResetMessage] = useState('');
  const [resetLoading, setResetLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setResetMessage('');
    setLoginLoading(true);
    try {
      await login(email.trim(), password);
    } catch (err) {
      console.error('Login error:', err);
      setLoginError('Credenciales incorrectas o usuario no autorizado.');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleResetPassword = async () => {
    setLoginError('');
    setResetMessage('');
    if (!email.trim()) {
      setLoginError('Ingresa tu correo electrónico arriba para enviar el enlace de recuperación.');
      return;
    }
    setResetLoading(true);
    try {
      await resetPassword(email.trim());
      setResetMessage('¡Enlace de recuperación enviado! Revisa tu bandeja o spam.');
    } catch (err) {
      console.error('Reset password error:', err);
      setLoginError('No se pudo enviar el correo de recuperación.');
    } finally {
      setResetLoading(false);
    }
  };

  return (
    <div className="admin-login-container">
      <div className="admin-login-card card-glass animate-fade-in">
        <div className="login-header">
          <img
            src="/bingotenango-logo.svg"
            alt="Bingotenango"
            className="bingotenango-animated-logo"
            style={{ width: '92px', marginBottom: '12px' }}
          />
          <h2>Gerencia Bingotenango</h2>
          <p>Ingresa con tu cuenta de administrador para operar la tómbola, boletos y CRM.</p>
        </div>

        <form onSubmit={handleLogin} className="login-form">
          <div className="admin-form-group">
            <label htmlFor="admin-email">Correo Electrónico</label>
            <input
              id="admin-email"
              type="email"
              required
              placeholder="admin@bingotenango.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="admin-form-group">
            <label htmlFor="admin-password">Contraseña</label>
            <input
              id="admin-password"
              type="password"
              required
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          {loginError && <div className="login-error-alert">{loginError}</div>}
          {resetMessage && <div className="login-success-alert">{resetMessage}</div>}

          <button type="submit" className="btn btn-primary btn-large" disabled={loginLoading || resetLoading}>
            {loginLoading ? 'Iniciando Sesión...' : 'Iniciar Sesión'}
          </button>

          <button
            type="button"
            onClick={handleResetPassword}
            disabled={loginLoading || resetLoading}
            style={{
              marginTop: '6px',
              fontSize: '0.85rem',
              color: 'var(--primary)',
              textDecoration: 'underline',
              cursor: 'pointer',
              textAlign: 'center',
            }}
          >
            {resetLoading ? 'Enviando enlace...' : '¿Olvidaste tu contraseña? Recuperar'}
          </button>
        </form>

        <button className="btn btn-secondary btn-sm back-to-site-btn" onClick={onBackToLobby}>
          ⬅ Volver a la Sala de Bingo
        </button>
      </div>
    </div>
  );
}
