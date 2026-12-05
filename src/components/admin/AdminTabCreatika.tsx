import { useMemo } from 'react';
import type { PortalConfig } from '../../types';
import { PILLAR_REGISTRY, type AdminTabType } from './adminNavConfig';
import { getModulesByCategory, SUTZ_ACCESS_MODE_META } from '../../config/sutzModulesCatalog';

interface AdminTabCreatikaProps {
  localConfig: PortalConfig;
  updateField: (section: string, field: string, value: unknown) => void;
  setActiveAdminTab?: (tab: AdminTabType) => void;
}

export default function AdminTabCreatika({
  localConfig,
  updateField,
  setActiveAdminTab,
}: AdminTabCreatikaProps) {
  const creatikaInfo = PILLAR_REGISTRY.creatika;
  const creatika = localConfig.creatika || {
    storyMachineIntro: 'Combina personaje, escenario y conflicto para generar ideas de historias al instante.',
    colorTheoryIntro: 'Explora la ciencia del color, modos HSL, contrastes y armonías interactivas.',
  };

  const creatikaModules = useMemo(
    () => getModulesByCategory(localConfig.sutzModules, 'creatika', false),
    [localConfig.sutzModules]
  );

  const handleChange = (field: string, value: string) => {
    updateField('creatika', field, value);
  };

  return (
    <div className="admin-card card-glass animate-fade-in">
      {/* Banner de Identidad del Pilar */}
      <div
        className="admin-nested-header"
        style={{
          borderLeft: `4px solid ${creatikaInfo.color}`,
          background: `linear-gradient(90deg, ${creatikaInfo.color}18 0%, transparent 100%)`,
          padding: '16px 20px',
          borderRadius: '12px',
          marginBottom: '24px',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <span className="admin-nested-icon" style={{ fontSize: '2.4rem' }}>{creatikaInfo.icon}</span>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <h3 style={{ margin: 0 }}>Proyecto {creatikaInfo.title}</h3>
              <span
                style={{
                  fontSize: '0.72rem',
                  fontWeight: 800,
                  background: `${creatikaInfo.color}25`,
                  color: creatikaInfo.color,
                  padding: '2px 8px',
                  borderRadius: '6px',
                  border: `1px solid ${creatikaInfo.color}50`,
                }}
              >
                {creatikaInfo.focusArea}
              </span>
            </div>
            <p className="tab-section-desc" style={{ margin: '4px 0 0', color: '#cbd5e1' }}>
              {creatikaInfo.tagline} — {creatikaInfo.description}
            </p>
          </div>
        </div>

        {setActiveAdminTab && (
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => setActiveAdminTab('sutz_modules')}
            >
              📦 Ordenar y Accesos ({creatikaModules.length})
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setActiveAdminTab('viaje_del_heroe')}
            >
              🦸 Viaje del Héroe
            </button>
          </div>
        )}
      </div>

      {/* Herramientas Principales del Pilar */}
      <div className="admin-form-section">
        <h4>🎨 Configuración de Textos Didácticos</h4>

        <div className="admin-form-row">
          <div className="admin-form-group">
            <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span>🎰 Máquina de Cuentos - Descripción / Enfoque Didáctico</span>
              <span style={{ fontSize: '0.72rem', background: 'rgba(236, 72, 153, 0.2)', color: '#f472b6', padding: '2px 8px', borderRadius: '4px', fontFamily: 'monospace', fontWeight: 700 }}>
                CRK-STORY-C01
              </span>
            </label>
            <textarea
              rows={3}
              value={creatika.storyMachineIntro || ''}
              onChange={(e) => handleChange('storyMachineIntro', e.target.value)}
              placeholder="Descripción del generador de historias aleatorias..."
            />
          </div>
        </div>

        <div className="admin-form-row">
          <div className="admin-form-group">
            <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span>🎨 Teoría del Color - Descripción / Enfoque Didáctico</span>
              <span style={{ fontSize: '0.72rem', background: 'rgba(236, 72, 153, 0.2)', color: '#f472b6', padding: '2px 8px', borderRadius: '4px', fontFamily: 'monospace', fontWeight: 700 }}>
                CRK-COLOR-C01
              </span>
            </label>
            <textarea
              rows={3}
              value={creatika.colorTheoryIntro || ''}
              onChange={(e) => handleChange('colorTheoryIntro', e.target.value)}
              placeholder="Descripción de la herramienta interactiva de teoría de color..."
            />
          </div>
        </div>
      </div>

      {/* Catálogo Dinámico y Ordenado de Módulos Creatika */}
      <div className="admin-form-section">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
          <div>
            <h4 style={{ margin: 0 }}>🚀 Módulos de Creatika ({creatikaModules.filter((m) => m.enabled).length} activos de {creatikaModules.length})</h4>
            <p className="admin-section-help" style={{ color: '#94a3b8', fontSize: '0.85rem', margin: '4px 0 0' }}>
              Sincronizado automáticamente con el Gestor de Módulos Sutz y reflejado en vivo en <code>/creatika</code>:
            </p>
          </div>
          <a
            href="/creatika"
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-primary btn-sm"
            style={{ textDecoration: 'none', background: `linear-gradient(135deg, ${creatikaInfo.color}, #9333ea)` }}
          >
            ✨ Abrir Hub Creatika ↗
          </a>
        </div>

        <div
          className="admin-quick-links-grid"
          style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '12px', marginTop: '14px' }}
        >
          {creatikaModules.map((mod) => {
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
                      background: 'rgba(236,72,153,0.2)',
                      color: '#f472b6',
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
    </div>
  );
}
