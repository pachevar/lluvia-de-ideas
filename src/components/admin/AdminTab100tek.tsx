import { useMemo, useState } from 'react';
import type { PortalConfig } from '../../types';
import { PILLAR_REGISTRY, type AdminTabType } from './adminNavConfig';
import { getModulesByCategory, SUTZ_ACCESS_MODE_META } from '../../config/sutzModulesCatalog';
import AdminTabSolarQr from './AdminTabSolarQr';

interface AdminTab100tekProps {
  localConfig: PortalConfig;
  updateField: (section: string, field: string, value: unknown) => void;
  setActiveAdminTab?: (tab: AdminTabType) => void;
}

export default function AdminTab100tek({
  localConfig,
  updateField,
  setActiveAdminTab,
}: AdminTab100tekProps) {
  const [subTab, setSubTab] = useState<'general' | 'solar_qr'>('general');

  const tekInfo = PILLAR_REGISTRY['100tek'];
  const tek100 = localConfig.tek100 || {
    numberSequencesIntro: 'Descubre patrones lógicos, sucesiones algebraicas y retos de agilidad mental.',
    solarSystemIntro: 'Navega en 3D por la órbita de los planetas y sus magnitudes astronómicas.',
  };

  const tekModules = useMemo(
    () => getModulesByCategory(localConfig.sutzModules, '100tek', false),
    [localConfig.sutzModules]
  );

  const handleChange = (field: string, value: string) => {
    updateField('tek100', field, value);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      <div className="admin-card card-glass animate-fade-in">
        {/* Banner de Identidad del Pilar */}
        <div
          className="admin-nested-header"
          style={{
            borderLeft: `4px solid ${tekInfo.color}`,
            background: `linear-gradient(90deg, ${tekInfo.color}18 0%, transparent 100%)`,
            padding: '16px 20px',
            borderRadius: '12px',
            marginBottom: '18px',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <span className="admin-nested-icon" style={{ fontSize: '2.4rem' }}>{tekInfo.icon}</span>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                <h3 style={{ margin: 0 }}>Suite {tekInfo.title}</h3>
                <span
                  style={{
                    fontSize: '0.72rem',
                    fontWeight: 800,
                    background: `${tekInfo.color}25`,
                    color: tekInfo.color,
                    padding: '2px 8px',
                    borderRadius: '6px',
                    border: `1px solid ${tekInfo.color}50`,
                  }}
                >
                  {tekInfo.focusArea}
                </span>
              </div>
              <p className="tab-section-desc" style={{ margin: '4px 0 0', color: '#cbd5e1' }}>
                {tekInfo.tagline} — {tekInfo.description}
              </p>
            </div>
          </div>

          {setActiveAdminTab && (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => setActiveAdminTab('sutz_modules')}
            >
              📦 Ordenar y Accesos ({tekModules.length})
            </button>
          )}
        </div>

        {/* Sub-pestañas unificadas: Módulos STEM | QR Sistema Solar */}
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '20px' }}>
          <button
            type="button"
            className={`btn btn-sm ${subTab === 'general' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setSubTab('general')}
          >
            ⚡ Módulos y Textos 100tek
          </button>
          <button
            type="button"
            className={`btn btn-sm ${subTab === 'solar_qr' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setSubTab('solar_qr')}
          >
            🪐 QR y Retos Sistema Solar 3D
          </button>
        </div>

        {subTab === 'general' && (
          <>
            {/* Herramientas Principales del Pilar */}
            <div className="admin-form-section">
              <h4>⚡ Configuración de Textos STEM</h4>

              <div className="admin-form-row">
                <div className="admin-form-group">
                  <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span>🔢 Secuencias Numéricas - Descripción / Enfoque Didáctico</span>
                    <span style={{ fontSize: '0.72rem', background: 'rgba(245, 158, 11, 0.2)', color: '#fbbf24', padding: '2px 8px', borderRadius: '4px', fontFamily: 'monospace', fontWeight: 700 }}>
                      TEK-SECUENCIAS-C01
                    </span>
                  </label>
                  <textarea
                    rows={3}
                    value={tek100.numberSequencesIntro || ''}
                    onChange={(e) => handleChange('numberSequencesIntro', e.target.value)}
                    placeholder="Descripción del generador y solución de secuencias numéricas..."
                  />
                </div>
              </div>

              <div className="admin-form-row">
                <div className="admin-form-group">
                  <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span>🪐 Sistema Solar 3D - Descripción / Enfoque Didáctico</span>
                    <span style={{ fontSize: '0.72rem', background: 'rgba(56, 189, 248, 0.2)', color: '#38bdf8', padding: '2px 8px', borderRadius: '4px', fontFamily: 'monospace', fontWeight: 700 }}>
                      TEK-SOLAR-C01
                    </span>
                  </label>
                  <textarea
                    rows={3}
                    value={tek100.solarSystemIntro || ''}
                    onChange={(e) => handleChange('solarSystemIntro', e.target.value)}
                    placeholder="Descripción de la simulación interactiva del sistema solar..."
                  />
                </div>
              </div>
            </div>

            {/* Catálogo Dinámico de Módulos 100tek */}
            <div className="admin-form-section">
              <h4>🚀 Módulos de 100tek ({tekModules.filter((m) => m.enabled).length} activos de {tekModules.length})</h4>
              <p className="admin-section-help" style={{ color: '#94a3b8', fontSize: '0.85rem' }}>
                Ciencia, anatomía, lógica y astronomía sincronizadas con el Gestor de Módulos Sutz:
              </p>

              <div
                className="admin-quick-links-grid"
                style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '12px', marginTop: '14px' }}
              >
                {tekModules.map((mod) => {
                  const accessInfo = SUTZ_ACCESS_MODE_META[mod.accessMode || 'public'];
                  return (
                    <a
                      key={mod.id}
                      href={mod.route}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-secondary"
                      style={{
                        textDecoration: 'none',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '10px',
                        padding: '12px 14px',
                        borderRadius: '10px',
                        opacity: mod.enabled ? 1 : 0.55,
                      }}
                    >
                      <span style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                        <span style={{ fontSize: '0.72rem', fontFamily: 'monospace', opacity: 0.7 }}>#{mod.order}</span>
                        <span>{mod.icon}</span>
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{mod.title}</span>
                      </span>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                        <span style={{ fontSize: '0.72rem' }} title={accessInfo.label}>
                          {accessInfo.icon}
                        </span>
                        <span
                          style={{
                            fontSize: '0.7rem',
                            fontFamily: 'monospace',
                            background: 'rgba(245,158,11,0.2)',
                            color: '#fbbf24',
                            padding: '2px 6px',
                            borderRadius: '4px',
                          }}
                        >
                          {mod.code}
                        </span>
                      </span>
                    </a>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </div>

      {subTab === 'solar_qr' && <AdminTabSolarQr />}
    </div>
  );
}
