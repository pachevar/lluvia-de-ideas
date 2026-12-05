import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePortalConfig } from '../../context/PortalConfigContext';
import { useSutzAccess } from '../../context/SutzAccessContext';
import { useAuth } from '../../context/AuthContext';
import { mergeSutzModules, SUTZ_ACCESS_MODE_META, SUTZ_CATEGORY_META } from '../../config/sutzModulesCatalog';
import { enqueueTelegramCodeRequest } from '../../services/sutzAccessService';
import { AuthModal } from '../auth/AuthModal';
import './SutzModuleGuard.css';

interface SutzModuleGuardProps {
  moduleId: string;
  children: React.ReactNode;
}

export default function SutzModuleGuard({ moduleId, children }: SutzModuleGuardProps) {
  const navigate = useNavigate();
  const { config } = usePortalConfig();
  const { user } = useAuth();
  const { canAccessModule, activateCode, telegramBotUsername } = useSutzAccess();

  const [codeInput, setCodeInput] = useState('');
  const [codeLoading, setCodeLoading] = useState(false);
  const [codeError, setCodeError] = useState('');
  const [codeSuccess, setCodeSuccess] = useState('');

  const [phoneInput, setPhoneInput] = useState('');
  const [tgLoading, setTgLoading] = useState(false);
  const [tgMessage, setTgMessage] = useState('');
  const [showAuthModal, setShowAuthModal] = useState(false);

  const moduleItem = useMemo(() => {
    const all = mergeSutzModules(config.sutzModules);
    return all.find((m) => m.id === moduleId);
  }, [config.sutzModules, moduleId]);

  const accessResult = canAccessModule(moduleItem);

  if (accessResult.allowed) {
    return <>{children}</>;
  }

  const catMeta = moduleItem ? SUTZ_CATEGORY_META[moduleItem.category] : null;
  const accessMeta = moduleItem
    ? SUTZ_ACCESS_MODE_META[moduleItem.accessMode || 'code']
    : SUTZ_ACCESS_MODE_META.code;

  const acceptsCode =
    accessResult.reason === 'code_required' ||
    accessResult.reason === 'code_or_account_required' ||
    accessResult.reason === 'teacher_only';

  const acceptsAccount =
    accessResult.reason === 'account_required' ||
    accessResult.reason === 'code_or_account_required' ||
    accessResult.reason === 'teacher_only';

  const handleActivateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCodeError('');
    setCodeSuccess('');
    setCodeLoading(true);
    try {
      const res = await activateCode(codeInput);
      if (!res.ok) {
        setCodeError(res.error || 'Código no válido.');
      } else {
        setCodeSuccess(`✅ Código "${res.codeDoc?.code}" activado. Verificando acceso...`);
        setCodeInput('');
      }
    } finally {
      setCodeLoading(false);
    }
  };

  const handleRequestTelegram = async (e: React.FormEvent) => {
    e.preventDefault();
    setTgMessage('');
    const digits = phoneInput.replace(/\D/g, '');
    if (digits.length < 8) {
      setTgMessage('Ingresa un número de teléfono válido de 8 dígitos.');
      return;
    }
    setTgLoading(true);
    try {
      const res = await enqueueTelegramCodeRequest({
        phone: digits,
        moduleTitle: moduleItem?.title || 'Módulo Sutz',
        moduleCode: moduleItem?.code || moduleId,
      });
      setTgMessage(
        res.hasLinkedChat
          ? '📲 ¡Solicitud enviada a tu Telegram! Revisa tu chat con el bot oficial de Sutz.'
          : '📲 Solicitud registrada. Si aún no has iniciado el bot en Telegram, ábrelo con el botón de abajo y comparte tu contacto para recibir tus códigos al instante.'
      );
      setPhoneInput('');
    } catch {
      setTgMessage('No se pudo enviar la solicitud en este momento. Intenta de nuevo.');
    } finally {
      setTgLoading(false);
    }
  };

  return (
    <div className="sutz-guard-screen">
      <div className="sutz-guard-card animate-fade-in">
        <div className="sutz-guard-header">
          <div className="sutz-guard-icon">{moduleItem?.icon || '🔐'}</div>
          <div>
            <div className="sutz-guard-badge">
              <span>{accessResult.reason === 'disabled' ? '🚧' : accessMeta.icon}</span>
              <span>
                {accessResult.reason === 'disabled'
                  ? 'Módulo Temporalmente Oculto'
                  : `${catMeta?.title || 'Sutz'} · ${accessMeta.label}`}
              </span>
            </div>
            <h1 className="sutz-guard-title">{moduleItem?.title || 'Módulo Protegido'}</h1>
            <p className="sutz-guard-desc">
              {accessResult.reason === 'disabled'
                ? 'Este módulo se encuentra desactivado desde Gerencia en este momento.'
                : moduleItem?.accessNote || accessMeta.description}
            </p>
          </div>
        </div>

        {/* Bloque 1: Activar Código (Prioritario) */}
        {acceptsCode && (
          <div className="sutz-guard-box">
            <h2 className="sutz-guard-box-title">🔑 Ingresar Código de Acceso</h2>
            <form onSubmit={handleActivateSubmit} className="sutz-guard-form-row">
              <input
                type="text"
                className="sutz-guard-input"
                placeholder="Ej: SUTZ-CRK-8421"
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                autoComplete="off"
                required
              />
              <button type="submit" className="sutz-guard-btn primary" disabled={codeLoading}>
                {codeLoading ? 'Validando...' : '🔓 Activar'}
              </button>
            </form>
            {codeError && <div className="sutz-guard-alert error">{codeError}</div>}
            {codeSuccess && <div className="sutz-guard-alert success">{codeSuccess}</div>}
          </div>
        )}

        {/* Bloque 2: Recibir código vía Telegram */}
        {acceptsCode && (
          <div className="sutz-guard-box">
            <h2 className="sutz-guard-box-title">📲 Recibir mi Código por Telegram</h2>
            <p style={{ margin: 0, fontSize: '0.84rem', color: '#94a3b8', lineHeight: 1.45 }}>
              Los códigos de acceso oficiales de Sutz se entregan directamente por Telegram. Ingresa tu número para consultar o vincular tu chat:
            </p>
            <form onSubmit={handleRequestTelegram} className="sutz-guard-form-row">
              <input
                type="tel"
                className="sutz-guard-input"
                placeholder="Teléfono (8 dígitos)"
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                required
              />
              <button type="submit" className="sutz-guard-btn telegram" disabled={tgLoading}>
                {tgLoading ? 'Enviando...' : '✈️ Solicitar'}
              </button>
            </form>
            {tgMessage && <div className="sutz-guard-alert success">{tgMessage}</div>}
            {telegramBotUsername && (
              <a
                href={`https://t.me/${telegramBotUsername.replace(/^@/, '')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="sutz-guard-btn secondary"
              >
                🤖 Abrir Bot @{telegramBotUsername.replace(/^@/, '')} en Telegram ↗
              </a>
            )}
          </div>
        )}

        {/* Bloque 3: Acceso por Cuenta Autorizada */}
        {acceptsAccount && (
          <div className="sutz-guard-box">
            <h2 className="sutz-guard-box-title">👤 Acceso con Cuenta Autorizada</h2>
            {user ? (
              <p style={{ margin: 0, fontSize: '0.85rem', color: '#cbd5e1' }}>
                Sesión iniciada como <strong>{user.email}</strong>, pero tu cuenta aún no tiene habilitado este módulo. Activa un código arriba o solicita habilitación a Gerencia.
              </p>
            ) : (
              <button
                type="button"
                className="sutz-guard-btn secondary"
                onClick={() => setShowAuthModal(true)}
              >
                🔐 Iniciar Sesión con mi Cuenta
              </button>
            )}
          </div>
        )}

        <div className="sutz-guard-footer">
          <button
            type="button"
            className="sutz-guard-btn secondary"
            onClick={() => navigate('/sutz')}
          >
            🗺️ Volver a Sutz
          </button>
          <button
            type="button"
            className="sutz-guard-btn secondary"
            onClick={() => navigate('/')}
          >
            🏠 Ir al Inicio
          </button>
        </div>
      </div>

      {showAuthModal && (
        <AuthModal isOpen={showAuthModal} onClose={() => setShowAuthModal(false)} />
      )}
    </div>
  );
}
