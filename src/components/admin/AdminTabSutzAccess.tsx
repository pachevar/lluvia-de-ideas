import React, { useEffect, useMemo, useState } from 'react';
import type {
  PortalConfig,
  SutzAccessCode,
  SutzAccessScopeType,
  SutzAccountGrant,
  SutzModuleCategory,
  TelegramChatRecord,
  TelegramOutboxItem,
} from '../../types';
import {
  SUTZ_CATEGORY_META,
  SUTZ_CATEGORY_ORDER,
  mergeSutzModules,
} from '../../config/sutzModulesCatalog';
import {
  deleteAccessCode,
  deleteAccountGrant,
  enqueueTelegramAccessCode,
  generateRandomSutzCode,
  normalizeAccessCode,
  normalizeEmailKey,
  saveAccessCode,
  saveAccountGrant,
  saveTelegramBotSettings,
  subscribeAccessCodes,
  subscribeAccountGrants,
  subscribeTelegramBotSettings,
  subscribeTelegramChats,
  subscribeTelegramOutbox,
  updateAccessCodeStatus,
} from '../../services/sutzAccessService';
import type { AdminTabType } from './adminNavConfig';
import './AdminTabSutzAccess.css';

interface AdminTabSutzAccessProps {
  localConfig: PortalConfig;
  setActiveAdminTab: (tab: AdminTabType) => void;
}

export default function AdminTabSutzAccess({
  localConfig,
  setActiveAdminTab,
}: AdminTabSutzAccessProps) {
  const [subTab, setSubTab] = useState<'codes' | 'accounts' | 'telegram'>('codes');
  const [toast, setToast] = useState<string | null>(null);

  const [codes, setCodes] = useState<SutzAccessCode[]>([]);
  const [grants, setGrants] = useState<SutzAccountGrant[]>([]);
  const [outbox, setOutbox] = useState<TelegramOutboxItem[]>([]);
  const [chats, setChats] = useState<TelegramChatRecord[]>([]);
  const [botUsername, setBotUsername] = useState('');

  // Formulario de Nuevo Código
  const [codeValue, setCodeValue] = useState(() => generateRandomSutzCode('SUTZ'));
  const [codeLabel, setCodeLabel] = useState('');
  const [codeInstitution, setCodeInstitution] = useState('');
  const [codeScopeType, setCodeScopeType] = useState<SutzAccessScopeType>('categories');
  const [codeCategories, setCodeCategories] = useState<SutzModuleCategory[]>(['creatika']);
  const [codeModuleIds, setCodeModuleIds] = useState<string[]>([]);
  const [codeRole, setCodeRole] = useState<'student' | 'teacher'>('student');
  const [codeMaxUses, setCodeMaxUses] = useState<number>(0);
  const [codeExpiresAt, setCodeExpiresAt] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [recipientPhone, setRecipientPhone] = useState('');
  const [sendNowViaTelegram, setSendNowViaTelegram] = useState(true);
  const [submittingCode, setSubmittingCode] = useState(false);

  // Formulario de Cuenta Autorizada
  const [grantEmail, setGrantEmail] = useState('');
  const [grantName, setGrantName] = useState('');
  const [grantInstitution, setGrantInstitution] = useState('');
  const [grantScopeType, setGrantScopeType] = useState<SutzAccessScopeType>('all');
  const [grantCategories, setGrantCategories] = useState<SutzModuleCategory[]>(['creatika', '100tek', 'lab']);
  const [grantModuleIds, setGrantModuleIds] = useState<string[]>([]);
  const [grantRole, setGrantRole] = useState<'student' | 'teacher'>('student');
  const [submittingGrant, setSubmittingGrant] = useState(false);

  const allModules = useMemo(
    () => mergeSutzModules(localConfig.sutzModules),
    [localConfig.sutzModules]
  );

  useEffect(() => {
    const u1 = subscribeAccessCodes(setCodes);
    const u2 = subscribeAccountGrants(setGrants);
    const u3 = subscribeTelegramOutbox(setOutbox);
    const u4 = subscribeTelegramChats(setChats);
    const u5 = subscribeTelegramBotSettings(({ botUsername: name }) => setBotUsername(name));
    return () => {
      u1();
      u2();
      u3();
      u4();
      u5();
    };
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4500);
  };

  const toggleCategory = (
    cat: SutzModuleCategory,
    list: SutzModuleCategory[],
    setter: React.Dispatch<React.SetStateAction<SutzModuleCategory[]>>
  ) => {
    setter(list.includes(cat) ? list.filter((c) => c !== cat) : [...list, cat]);
  };

  const toggleModuleId = (
    modId: string,
    list: string[],
    setter: React.Dispatch<React.SetStateAction<string[]>>
  ) => {
    setter(list.includes(modId) ? list.filter((id) => id !== modId) : [...list, modId]);
  };

  const handleCreateCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = normalizeAccessCode(codeValue);
    if (!cleanCode || !codeLabel.trim()) return;

    setSubmittingCode(true);
    try {
      const newCode: SutzAccessCode = {
        id: cleanCode,
        code: cleanCode,
        label: codeLabel.trim(),
        institution: codeInstitution.trim() || undefined,
        scopeType: codeScopeType,
        allowedCategories: codeScopeType === 'categories' ? codeCategories : [],
        allowedModuleIds: codeScopeType === 'modules' ? codeModuleIds : [],
        grantedRole: codeRole,
        status: 'active',
        maxUses: Number(codeMaxUses) || 0,
        usedCount: 0,
        expiresAt: codeExpiresAt ? new Date(`${codeExpiresAt}T23:59:59`).toISOString() : undefined,
        recipientName: recipientName.trim() || undefined,
        recipientPhone: recipientPhone.trim() || undefined,
        createdAt: new Date().toISOString(),
      };

      await saveAccessCode(newCode);

      if (sendNowViaTelegram && recipientPhone.trim()) {
        const res = await enqueueTelegramAccessCode({
          codeDoc: newCode,
          phone: recipientPhone.trim(),
          recipientName: recipientName.trim() || codeLabel.trim(),
        });
        showToast(
          res.resolvedChatId
            ? `✅ Código ${cleanCode} creado y encolado en Telegram para entrega inmediata.`
            : `✅ Código ${cleanCode} creado y encolado en Telegram (se entregará en cuanto el usuario vincule su teléfono en el bot).`
        );
      } else {
        showToast(`✅ Código ${cleanCode} creado correctamente.`);
      }

      setCodeValue(generateRandomSutzCode('SUTZ'));
      setCodeLabel('');
      setRecipientName('');
      setRecipientPhone('');
    } catch (err) {
      console.error('[AdminTabSutzAccess] Error creando código:', err);
      showToast('⚠️ No se pudo guardar el código en Firestore.');
    } finally {
      setSubmittingCode(false);
    }
  };

  const handleSendCodeTelegram = async (item: SutzAccessCode) => {
    const phone =
      item.recipientPhone ||
      window.prompt(`Ingresa el teléfono (8 dígitos) para enviar el código ${item.code} por Telegram:`) ||
      '';
    if (!phone.trim()) return;

    try {
      const res = await enqueueTelegramAccessCode({
        codeDoc: item,
        phone: phone.trim(),
        recipientName: item.recipientName || item.label,
      });
      showToast(
        res.resolvedChatId
          ? `📲 Código ${item.code} enviado a la cola de Telegram (chat vinculado).`
          : `📲 Código ${item.code} encolado para el teléfono ${phone.trim()} (pendiente de vinculación con el bot).`
      );
    } catch {
      showToast('⚠️ Error encolando el envío por Telegram.');
    }
  };

  const handleCopyOneTapLink = (code: string) => {
    const url = `${window.location.origin}/sutz?sutz_code=${encodeURIComponent(code)}`;
    navigator.clipboard.writeText(url).then(() => {
      showToast(`📋 Enlace de 1 toque copiado: ${url}`);
    });
  };

  const handleCreateAccountGrant = async (e: React.FormEvent) => {
    e.preventDefault();
    const email = normalizeEmailKey(grantEmail);
    if (!email) return;

    setSubmittingGrant(true);
    try {
      const grant: SutzAccountGrant = {
        id: email,
        email,
        displayName: grantName.trim() || undefined,
        institution: grantInstitution.trim() || undefined,
        scopeType: grantScopeType,
        allowedCategories: grantScopeType === 'categories' ? grantCategories : [],
        allowedModuleIds: grantScopeType === 'modules' ? grantModuleIds : [],
        grantedRole: grantRole,
        status: 'active',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      await saveAccountGrant(grant);
      showToast(`✅ Permiso automático guardado para ${email}.`);
      setGrantEmail('');
      setGrantName('');
      setGrantInstitution('');
    } catch (err) {
      console.error('[AdminTabSutzAccess] Error guardando permiso de cuenta:', err);
      showToast('⚠️ No se pudo guardar la autorización de cuenta.');
    } finally {
      setSubmittingGrant(false);
    }
  };

  const handleSaveBotConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await saveTelegramBotSettings({ botUsername });
      showToast(`🤖 Bot @${botUsername.replace(/^@/, '')} guardado correctamente.`);
    } catch {
      showToast('⚠️ No se pudo guardar el nombre del bot.');
    }
  };

  const describeScope = (item: Pick<SutzAccessCode, 'scopeType' | 'allowedCategories' | 'allowedModuleIds'>) => {
    if (item.scopeType === 'all') return '🌐 Todo Sutz (Creatika + 100tek + LAB)';
    if (item.scopeType === 'categories') {
      return item.allowedCategories.map((c) => `${SUTZ_CATEGORY_META[c].icon} ${SUTZ_CATEGORY_META[c].title}`).join(' · ') || 'Sin categorías';
    }
    return `📦 ${item.allowedModuleIds.length} módulo(s) específico(s)`;
  };

  return (
    <div className="sutz-access-tab animate-fade-in">
      {/* Cabecera */}
      <div className="sutz-access-hero">
        <div>
          <h3>🔐 Códigos de Acceso & Entrega por Telegram</h3>
          <p>
            Genera códigos por <strong>categoría (Creatika, 100tek, LAB)</strong>, por <strong>módulo</strong> o para <strong>todo Sutz</strong>, envíalos directamente por <strong>Telegram</strong> con botón de 1 toque y administra cuentas autorizadas.
          </p>
        </div>
        <button
          type="button"
          className="sutz-access-btn"
          onClick={() => setActiveAdminTab('sutz_modules')}
        >
          📦 Configurar qué módulos piden código
        </button>
      </div>

      {toast && <div className="sutz-access-toast">{toast}</div>}

      {/* Sub-pestañas */}
      <div className="sutz-access-subtabs">
        <button
          type="button"
          className={`sutz-access-subtab ${subTab === 'codes' ? 'active' : ''}`}
          onClick={() => setSubTab('codes')}
        >
          🔑 Códigos de Acceso ({codes.length})
        </button>
        <button
          type="button"
          className={`sutz-access-subtab ${subTab === 'accounts' ? 'active' : ''}`}
          onClick={() => setSubTab('accounts')}
        >
          👤 Cuentas Autorizadas ({grants.length})
        </button>
        <button
          type="button"
          className={`sutz-access-subtab ${subTab === 'telegram' ? 'active' : ''}`}
          onClick={() => setSubTab('telegram')}
        >
          🤖 Telegram & Bandeja ({outbox.filter((o) => o.status === 'pending').length} pendientes)
        </button>
      </div>

      {/* ================================================================
          SUB-PESTAÑA 1: CÓDIGOS DE ACCESO (PRIORITARIO)
         ================================================================ */}
      {subTab === 'codes' && (
        <>
          <form className="sutz-access-card" onSubmit={handleCreateCode}>
            <h4>✨ Crear Nuevo Código de Acceso</h4>

            <div className="sutz-access-form-grid">
              <div className="sutz-access-field">
                <label>Código Único</label>
                <div style={{ display: 'flex', gap: '6px' }}>
                  <input
                    type="text"
                    required
                    value={codeValue}
                    onChange={(e) => setCodeValue(e.target.value.toUpperCase())}
                    placeholder="SUTZ-CRK-8421"
                  />
                  <button
                    type="button"
                    className="sutz-access-btn"
                    onClick={() => setCodeValue(generateRandomSutzCode('SUTZ'))}
                    title="Generar nuevo código aleatorio"
                  >
                    🎲
                  </button>
                </div>
              </div>

              <div className="sutz-access-field span-2">
                <label>Nombre del Paquete / Colegio / Beneficiario</label>
                <input
                  type="text"
                  required
                  value={codeLabel}
                  onChange={(e) => setCodeLabel(e.target.value)}
                  placeholder="Ej: Colegio Valle del Sol — Pack Creatika 2026"
                />
              </div>

              <div className="sutz-access-field">
                <label>Alcance del Código</label>
                <select
                  value={codeScopeType}
                  onChange={(e) => setCodeScopeType(e.target.value as SutzAccessScopeType)}
                >
                  <option value="all">🌐 Todo Sutz (Creatika + 100tek + LAB)</option>
                  <option value="categories">📂 Por Categorías (Creatika / 100tek / LAB)</option>
                  <option value="modules">📦 Módulos Específicos</option>
                </select>
              </div>

              <div className="sutz-access-field">
                <label>Rol que Otorga</label>
                <select
                  value={codeRole}
                  onChange={(e) => setCodeRole(e.target.value as 'student' | 'teacher')}
                >
                  <option value="student">🎓 Estudiante</option>
                  <option value="teacher">🍎 Docente (incluye módulos exclusivos)</option>
                </select>
              </div>

              <div className="sutz-access-field">
                <label>Límite de Usos (0 = Ilimitado)</label>
                <input
                  type="number"
                  min={0}
                  value={codeMaxUses}
                  onChange={(e) => setCodeMaxUses(Number(e.target.value))}
                />
              </div>

              {codeScopeType === 'categories' && (
                <div className="sutz-access-field full">
                  <label>Categorías Habilitadas</label>
                  <div className="sutz-access-checks">
                    {SUTZ_CATEGORY_ORDER.map((catId) => {
                      const meta = SUTZ_CATEGORY_META[catId];
                      const selected = codeCategories.includes(catId);
                      return (
                        <button
                          key={catId}
                          type="button"
                          className={`sutz-access-check-pill ${selected ? 'selected' : ''}`}
                          onClick={() => toggleCategory(catId, codeCategories, setCodeCategories)}
                        >
                          <span>{selected ? '✅' : '⬜'}</span>
                          <span>{meta.icon} {meta.title}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {codeScopeType === 'modules' && (
                <div className="sutz-access-field full">
                  <label>Selecciona los Módulos Habilitados</label>
                  <div className="sutz-access-checks">
                    {allModules.map((mod) => {
                      const selected = codeModuleIds.includes(mod.id);
                      return (
                        <button
                          key={mod.id}
                          type="button"
                          className={`sutz-access-check-pill ${selected ? 'selected' : ''}`}
                          onClick={() => toggleModuleId(mod.id, codeModuleIds, setCodeModuleIds)}
                        >
                          <span>{selected ? '✅' : '⬜'}</span>
                          <span>{mod.icon} {mod.title}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="sutz-access-field">
                <label>Destinatario (Opcional)</label>
                <input
                  type="text"
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  placeholder="Ej: Prof. María Morales"
                />
              </div>

              <div className="sutz-access-field">
                <label>Teléfono Telegram (8 dígitos)</label>
                <input
                  type="tel"
                  value={recipientPhone}
                  onChange={(e) => setRecipientPhone(e.target.value)}
                  placeholder="Ej: 46741239"
                />
              </div>

              <div className="sutz-access-field">
                <label>Fecha de Vencimiento (Opcional)</label>
                <input
                  type="date"
                  value={codeExpiresAt}
                  onChange={(e) => setCodeExpiresAt(e.target.value)}
                />
              </div>

              <div className="sutz-access-field">
                <label>Institución / Colegio (Opcional)</label>
                <input
                  type="text"
                  value={codeInstitution}
                  onChange={(e) => setCodeInstitution(e.target.value)}
                  placeholder="Ej: Colegio San José"
                />
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '0.88rem', color: '#cbd5e1' }}>
                <input
                  type="checkbox"
                  checked={sendNowViaTelegram}
                  onChange={(e) => setSendNowViaTelegram(e.target.checked)}
                />
                <span>📲 Encolar envío automático por Telegram si ingresé teléfono</span>
              </label>

              <button type="submit" className="sutz-access-btn primary" disabled={submittingCode}>
                {submittingCode ? 'Guardando...' : '🔑 Crear Código de Acceso'}
              </button>
            </div>
          </form>

          {/* Lista de códigos creados */}
          <div className="sutz-access-card">
            <h4>📋 Códigos Activos y Emitidos ({codes.length})</h4>
            {codes.length === 0 ? (
              <p style={{ color: '#94a3b8', margin: 0, fontSize: '0.88rem' }}>
                Aún no hay códigos creados. Crea el primero arriba para distribuirlo por Telegram.
              </p>
            ) : (
              <div className="sutz-access-list">
                {codes.map((item) => (
                  <div
                    key={item.id}
                    className={`sutz-access-item ${item.status !== 'active' ? 'revoked' : ''}`}
                  >
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                        <span className="sutz-access-code-pill">{item.code}</span>
                        <strong style={{ color: '#f8fafc' }}>{item.label}</strong>
                        <span style={{ fontSize: '0.76rem', color: item.status === 'active' ? '#34d399' : '#fb7185', fontWeight: 800 }}>
                          {item.status === 'active' ? '🟢 Activo' : '🔴 Revocado'}
                        </span>
                      </div>
                      <div className="sutz-access-meta">
                        <span>{describeScope(item)}</span>
                        <span>· {item.grantedRole === 'teacher' ? '🍎 Docente' : '🎓 Estudiante'}</span>
                        <span>· Usos: {item.usedCount || 0}{item.maxUses > 0 ? ` / ${item.maxUses}` : ' (ilimitado)'}</span>
                        {item.recipientPhone && <span>· 📱 {item.recipientPhone}</span>}
                        {item.sentViaTelegramAt && <span>· ✈️ Enviado por Telegram</span>}
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="sutz-access-btn telegram"
                        onClick={() => handleSendCodeTelegram(item)}
                      >
                        📲 Enviar Telegram
                      </button>
                      <button
                        type="button"
                        className="sutz-access-btn"
                        onClick={() => handleCopyOneTapLink(item.code)}
                      >
                        📋 Link 1-Toque
                      </button>
                      <button
                        type="button"
                        className="sutz-access-btn"
                        onClick={() =>
                          updateAccessCodeStatus(
                            item.id,
                            item.status === 'active' ? 'revoked' : 'active'
                          )
                        }
                      >
                        {item.status === 'active' ? '⏸️ Revocar' : '▶️ Reactivar'}
                      </button>
                      <button
                        type="button"
                        className="sutz-access-btn danger"
                        onClick={() => {
                          if (window.confirm(`¿Eliminar permanentemente el código ${item.code}?`)) {
                            void deleteAccessCode(item.id);
                          }
                        }}
                      >
                        🗑️
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {/* ================================================================
          SUB-PESTAÑA 2: CUENTAS AUTORIZADAS
         ================================================================ */}
      {subTab === 'accounts' && (
        <>
          <form className="sutz-access-card" onSubmit={handleCreateAccountGrant}>
            <h4>👤 Autorizar Cuenta por Correo</h4>

            <div className="sutz-access-form-grid">
              <div className="sutz-access-field">
                <label>Correo Electrónico</label>
                <input
                  type="email"
                  required
                  value={grantEmail}
                  onChange={(e) => setGrantEmail(e.target.value)}
                  placeholder="docente@colegio.edu.gt"
                />
              </div>

              <div className="sutz-access-field">
                <label>Nombre (Opcional)</label>
                <input
                  type="text"
                  value={grantName}
                  onChange={(e) => setGrantName(e.target.value)}
                  placeholder="Prof. Carlos Ruiz"
                />
              </div>

              <div className="sutz-access-field">
                <label>Institución (Opcional)</label>
                <input
                  type="text"
                  value={grantInstitution}
                  onChange={(e) => setGrantInstitution(e.target.value)}
                  placeholder="Colegio Valle del Sol"
                />
              </div>

              <div className="sutz-access-field">
                <label>Alcance</label>
                <select
                  value={grantScopeType}
                  onChange={(e) => setGrantScopeType(e.target.value as SutzAccessScopeType)}
                >
                  <option value="all">🌐 Todo Sutz</option>
                  <option value="categories">📂 Por Categorías</option>
                  <option value="modules">📦 Módulos Específicos</option>
                </select>
              </div>

              <div className="sutz-access-field">
                <label>Rol</label>
                <select
                  value={grantRole}
                  onChange={(e) => setGrantRole(e.target.value as 'student' | 'teacher')}
                >
                  <option value="student">🎓 Estudiante</option>
                  <option value="teacher">🍎 Docente</option>
                </select>
              </div>

              {grantScopeType === 'categories' && (
                <div className="sutz-access-field full">
                  <label>Categorías Habilitadas</label>
                  <div className="sutz-access-checks">
                    {SUTZ_CATEGORY_ORDER.map((catId) => {
                      const meta = SUTZ_CATEGORY_META[catId];
                      const selected = grantCategories.includes(catId);
                      return (
                        <button
                          key={catId}
                          type="button"
                          className={`sutz-access-check-pill ${selected ? 'selected' : ''}`}
                          onClick={() => toggleCategory(catId, grantCategories, setGrantCategories)}
                        >
                          <span>{selected ? '✅' : '⬜'}</span>
                          <span>{meta.icon} {meta.title}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {grantScopeType === 'modules' && (
                <div className="sutz-access-field full">
                  <label>Módulos Habilitados</label>
                  <div className="sutz-access-checks">
                    {allModules.map((mod) => {
                      const selected = grantModuleIds.includes(mod.id);
                      return (
                        <button
                          key={mod.id}
                          type="button"
                          className={`sutz-access-check-pill ${selected ? 'selected' : ''}`}
                          onClick={() => toggleModuleId(mod.id, grantModuleIds, setGrantModuleIds)}
                        >
                          <span>{selected ? '✅' : '⬜'}</span>
                          <span>{mod.icon} {mod.title}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button type="submit" className="sutz-access-btn primary" disabled={submittingGrant}>
                {submittingGrant ? 'Guardando...' : '💾 Guardar Permiso de Cuenta'}
              </button>
            </div>
          </form>

          <div className="sutz-access-card">
            <h4>📋 Cuentas Autorizadas ({grants.length})</h4>
            {grants.length === 0 ? (
              <p style={{ color: '#94a3b8', margin: 0, fontSize: '0.88rem' }}>
                No hay cuentas autorizadas explícitamente todavía.
              </p>
            ) : (
              <div className="sutz-access-list">
                {grants.map((g) => (
                  <div key={g.id} className="sutz-access-item">
                    <div>
                      <strong style={{ color: '#f8fafc' }}>{g.email}</strong>{' '}
                      {g.displayName && <span style={{ color: '#94a3b8' }}>({g.displayName})</span>}
                      <div className="sutz-access-meta">
                        <span>{describeScope(g)}</span>
                        <span>· {g.grantedRole === 'teacher' ? '🍎 Docente' : '🎓 Estudiante'}</span>
                        {g.institution && <span>· 🏫 {g.institution}</span>}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="sutz-access-btn danger"
                      onClick={() => {
                        if (window.confirm(`¿Revocar el acceso de ${g.email}?`)) {
                          void deleteAccountGrant(g.email);
                        }
                      }}
                    >
                      🗑️ Revocar
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {/* ================================================================
          SUB-PESTAÑA 3: BOT DE TELEGRAM & BANDEJA DE SALIDA
         ================================================================ */}
      {subTab === 'telegram' && (
        <>
          <form className="sutz-access-card" onSubmit={handleSaveBotConfig}>
            <h4>🤖 Configuración del Bot Oficial de Códigos Sutz</h4>
            <div className="sutz-access-form-grid">
              <div className="sutz-access-field span-2">
                <label>Usuario del Bot en Telegram (sin @)</label>
                <input
                  type="text"
                  value={botUsername}
                  onChange={(e) => setBotUsername(e.target.value)}
                  placeholder="Ej: SutzAccesoBot"
                />
              </div>
              <div className="sutz-access-field" style={{ justifyContent: 'flex-end' }}>
                <button type="submit" className="sutz-access-btn telegram">
                  💾 Guardar Bot
                </button>
              </div>
            </div>
            <p style={{ margin: 0, fontSize: '0.82rem', color: '#94a3b8' }}>
              Para activar el envío automático en segundo plano, configura <code>TELEGRAM_BOT_TOKEN</code> en tu <code>.env</code> y ejecuta <code>npm run sutz:bot</code>.
            </p>
          </form>

          <div className="sutz-access-card">
            <h4>📱 Teléfonos Vinculados en Telegram ({chats.length})</h4>
            {chats.length === 0 ? (
              <p style={{ color: '#94a3b8', margin: 0, fontSize: '0.88rem' }}>
                Aún no hay usuarios vinculados. Cuando un estudiante toque /start y comparta su teléfono en el bot, aparecerá aquí automáticamente.
              </p>
            ) : (
              <div className="sutz-access-list">
                {chats.map((c) => (
                  <div key={String(c.chatId)} className="sutz-access-item">
                    <div>
                      <strong style={{ color: '#f8fafc' }}>{c.firstName || 'Usuario'}</strong>{' '}
                      {c.username && <span style={{ color: '#38bdf8' }}>@{c.username}</span>}
                      <div className="sutz-access-meta">
                        <span>Chat ID: {String(c.chatId)}</span>
                        {c.phone && <span>· 📱 Tel: {c.phone}</span>}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="sutz-access-card">
            <h4>📤 Cola de Envíos Telegram (`telegram_outbox`: {outbox.length})</h4>
            {outbox.length === 0 ? (
              <p style={{ color: '#94a3b8', margin: 0, fontSize: '0.88rem' }}>
                Sin mensajes en cola todavía.
              </p>
            ) : (
              <div className="sutz-access-list">
                {outbox.map((o) => (
                  <div key={o.id} className="sutz-access-item">
                    <div>
                      <strong style={{ color: '#f8fafc' }}>
                        {o.codeId ? `🔑 ${o.codeId}` : '📩 Notificación Telegram'}
                      </strong>
                      <div className="sutz-access-meta">
                        <span>Estado: <strong>{o.status}</strong></span>
                        {o.phone && <span>· 📱 {o.phone}</span>}
                        {o.chatId && <span>· Chat: {String(o.chatId)}</span>}
                        {o.error && <span style={{ color: '#fb7185' }}>· Error: {o.error}</span>}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
