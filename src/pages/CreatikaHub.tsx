import { useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import LandingTopBar from '../components/landing/LandingTopBar';
import { usePortalConfig } from '../context/PortalConfigContext';
import { useSutzAccess } from '../context/SutzAccessContext';
import { getModulesByCategory, SUTZ_ACCESS_MODE_META } from '../config/sutzModulesCatalog';
import { soundEffects } from '../utils/soundEffects';
import './CreatikaHub.css';

export default function CreatikaHub() {
  const navigate = useNavigate();
  const { config } = usePortalConfig();
  const { canAccessModule } = useSutzAccess();

  const creatikaApps = useMemo(
    () => getModulesByCategory(config.sutzModules, 'creatika', true),
    [config.sutzModules]
  );

  useEffect(() => {
    document.body.classList.add('home-page-active');
    return () => {
      document.body.classList.remove('home-page-active');
    };
  }, []);

  const handleOpenApp = (route: string) => {
    soundEffects.playClick();
    if (route.startsWith('http')) {
      window.open(route, '_blank', 'noopener,noreferrer');
      return;
    }
    navigate(route);
  };

  return (
    <div className="creatika-hub-wrapper animate-fade-in">
      <LandingTopBar slogan="Suite Creatika · Expresión, Arte y Pedagogía" showHomeButton />

      <main className="creatika-hub-content">
        {/* Header Hero */}
        <header className="creatika-hub-header">
          <div className="creatika-badge-hud">✨ SUITE CREATIKA · EDITORIAL LLUVIA DE IDEAS</div>
          <h1 className="creatika-main-title">
            Laboratorio de <span className="creatika-title-gradient">Creatividad & Arte</span>
          </h1>
          <p className="creatika-subtitle">
            Herramientas interactivas diseñadas para estimular la imaginación, la composición visual, la escritura creativa y el desarrollo del pensamiento crítico.
          </p>
        </header>

        {/* Grid de Aplicaciones (Ordenado y administrado desde Gerencia) */}
        <div className="creatika-cards-grid">
          {creatikaApps.map((app) => {
            const accessMeta = SUTZ_ACCESS_MODE_META[app.accessMode || 'public'];
            const accessCheck = canAccessModule(app);
            const cardGradient =
              app.gradient ||
              `linear-gradient(135deg, ${app.accentColor}28 0%, rgba(15,23,42,0.08) 100%)`;

            return (
              <div
                key={app.id}
                className="creatika-card card-glass"
                style={{
                  borderColor: `${app.accentColor}55`,
                  background: cardGradient,
                }}
                onMouseEnter={() => soundEffects.playHover()}
                onClick={() => handleOpenApp(app.route)}
              >
                <div className="creatika-card-top">
                  <div
                    className="creatika-icon-box"
                    style={{
                      background: `radial-gradient(circle, ${app.accentColor}33 0%, rgba(0,0,0,0.4) 100%)`,
                      borderColor: `${app.accentColor}88`,
                    }}
                  >
                    <span className="creatika-icon">{app.icon}</span>
                  </div>
                  <div className="creatika-meta">
                    <span className="creatika-tag" style={{ color: app.accentColor }}>
                      {app.tag}
                    </span>
                    <span className="creatika-badge">
                      {app.badge}
                      {app.accessMode !== 'public' ? ` · ${accessMeta.icon} ${accessMeta.shortLabel}` : ''}
                    </span>
                  </div>
                </div>

                <div className="creatika-card-body">
                  <h3 className="creatika-card-title">{app.title}</h3>
                  <p className="creatika-card-desc">{app.description}</p>
                </div>

                <div className="creatika-card-footer">
                  <button
                    className="creatika-action-btn"
                    style={{
                      background: accessCheck.allowed
                        ? `linear-gradient(90deg, ${app.accentColor}, #0284c7)`
                        : 'linear-gradient(90deg, #d97706, #f59e0b)',
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleOpenApp(app.route);
                    }}
                  >
                    <span>
                      {accessCheck.allowed
                        ? accessCheck.grantedBy === 'code'
                          ? '🔓 Desbloqueado · Entrar'
                          : 'Entrar a la Herramienta'
                        : '🔑 Ingresar con Código'}
                    </span>
                    <span>➔</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}
