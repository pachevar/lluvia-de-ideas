import React, { useMemo, useState } from 'react';
import type {
  PortalConfig,
  SutzModuleAccessMode,
  SutzModuleCategory,
  SutzModuleItem,
} from '../../types';
import { usePortalConfig } from '../../context/PortalConfigContext';
import {
  DEFAULT_SUTZ_MODULES,
  SUTZ_ACCESS_MODE_META,
  SUTZ_CATEGORY_META,
  SUTZ_CATEGORY_ORDER,
  mergeSutzModules,
  normalizeCategoryOrders,
} from '../../config/sutzModulesCatalog';
import type { AdminTabType } from './adminNavConfig';
import './AdminTabSutzModules.css';

interface AdminTabSutzModulesProps {
  localConfig: PortalConfig;
  setLocalConfig: React.Dispatch<React.SetStateAction<PortalConfig | null>>;
  setActiveAdminTab: (tab: AdminTabType) => void;
}

type CategoryFilter = 'todos' | SutzModuleCategory;

export default function AdminTabSutzModules({
  localConfig,
  setLocalConfig,
  setActiveAdminTab,
}: AdminTabSutzModulesProps) {
  const { saveSutzModulesToFirestore } = usePortalConfig();

  const [activeCategory, setActiveCategory] = useState<CategoryFilter>('todos');
  const [searchQuery, setSearchQuery] = useState('');
  const [accessFilter, setAccessFilter] = useState<'all' | SutzModuleAccessMode>('all');
  const [savingModules, setSavingModules] = useState(false);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  // Estado del modal de creación / edición
  const [editingModule, setEditingModule] = useState<SutzModuleItem | null>(null);
  const [isNewModule, setIsNewModule] = useState(false);

  const allModules = useMemo(
    () => mergeSutzModules(localConfig.sutzModules),
    [localConfig.sutzModules]
  );

  const mapHexes = useMemo(() => localConfig.map || [], [localConfig.map]);

  const showToast = (msg: string) => {
    setStatusBanner(msg);
    setTimeout(() => setStatusBanner(null), 4000);
  };

  const persistModules = async (nextRaw: SutzModuleItem[], message: string) => {
    const normalized = normalizeCategoryOrders(nextRaw);
    setLocalConfig((prev) => (prev ? { ...prev, sutzModules: normalized } : prev));
    setSavingModules(true);
    try {
      await saveSutzModulesToFirestore(normalized);
      showToast(message);
    } catch (err) {
      console.error('[AdminTabSutzModules] Error guardando módulos Sutz:', err);
      showToast('⚠️ Cambios locales aplicados; usa "Guardar Todo" para reintentar en Firestore.');
    } finally {
      setSavingModules(false);
    }
  };

  const findMappedHex = (mod: SutzModuleItem) => {
    const cleanRoute = mod.route.split('?')[0].replace(/\/+$/, '').toLowerCase();
    return mapHexes.find((h) => {
      if (h.code && mod.code && h.code.toUpperCase() === mod.code.toUpperCase()) return true;
      const target = (h.action?.target || '').split('?')[0].replace(/\/+$/, '').toLowerCase();
      return Boolean(target && cleanRoute && target === cleanRoute);
    });
  };

  const handleMoveModule = (mod: SutzModuleItem, direction: 'up' | 'down') => {
    const categoryItems = allModules
      .filter((m) => m.category === mod.category)
      .sort((a, b) => a.order - b.order);

    const idx = categoryItems.findIndex((m) => m.id === mod.id);
    const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (idx < 0 || swapIdx < 0 || swapIdx >= categoryItems.length) return;

    const reordered = [...categoryItems];
    const [moved] = reordered.splice(idx, 1);
    reordered.splice(swapIdx, 0, moved);

    const updatedOrders = new Map<string, number>();
    reordered.forEach((item, index) => updatedOrders.set(item.id, index + 1));

    const nextAll = allModules.map((item) =>
      updatedOrders.has(item.id)
        ? { ...item, order: updatedOrders.get(item.id)! }
        : item
    );

    void persistModules(
      nextAll,
      `✅ Orden actualizado en ${SUTZ_CATEGORY_META[mod.category].title}: "${mod.title}" (#${swapIdx + 1}).`
    );
  };

  const handleToggleEnabled = (mod: SutzModuleItem) => {
    const nextEnabled = !mod.enabled;
    const nextAll = allModules.map((item) =>
      item.id === mod.id ? { ...item, enabled: nextEnabled } : item
    );
    void persistModules(
      nextAll,
      nextEnabled
        ? `🟢 "${mod.title}" ahora está activo y visible.`
        : `⚪ "${mod.title}" quedó oculto en los hubs públicos.`
    );
  };

  const handleAccessModeChange = (mod: SutzModuleItem, mode: SutzModuleAccessMode) => {
    const nextAll = allModules.map((item) =>
      item.id === mod.id ? { ...item, accessMode: mode } : item
    );
    const label = SUTZ_ACCESS_MODE_META[mode].label;
    void persistModules(nextAll, `🔐 Acceso de "${mod.title}" configurado como: ${label}.`);
  };

  const handleOpenCreateModal = (defaultCat?: SutzModuleCategory) => {
    const cat: SutzModuleCategory =
      defaultCat || (activeCategory === 'todos' ? 'creatika' : activeCategory);
    const meta = SUTZ_CATEGORY_META[cat];
    const existingCount = allModules.filter((m) => m.category === cat).length;
    const nextNum = String(existingCount + 1).padStart(2, '0');

    setIsNewModule(true);
    setEditingModule({
      id: `custom_${cat}_${Date.now()}`,
      code: `${meta.codePrefix}-MODULO-C${nextNum}`,
      category: cat,
      order: existingCount + 1,
      enabled: true,
      title: '',
      badge: 'Módulo Interactivo',
      tag: meta.title.toUpperCase(),
      description: '',
      icon: meta.icon,
      route: `/${cat}/nuevo-modulo`,
      accentColor: meta.accentColor,
      accessMode: 'code',
      isCustom: true,
    });
  };

  const handleOpenEditModal = (mod: SutzModuleItem) => {
    setIsNewModule(false);
    setEditingModule({ ...mod });
  };

  const handleSaveModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingModule || !editingModule.title.trim() || !editingModule.route.trim()) return;

    const cleanItem: SutzModuleItem = {
      ...editingModule,
      title: editingModule.title.trim(),
      code: editingModule.code.trim().toUpperCase(),
      route: editingModule.route.trim(),
      badge: editingModule.badge.trim() || 'Módulo Sutz',
      tag: editingModule.tag.trim().toUpperCase() || SUTZ_CATEGORY_META[editingModule.category].title.toUpperCase(),
      description: editingModule.description.trim(),
      icon: editingModule.icon.trim() || SUTZ_CATEGORY_META[editingModule.category].icon,
    };

    const nextAll = isNewModule
      ? [...allModules, cleanItem]
      : allModules.map((m) => (m.id === cleanItem.id ? cleanItem : m));

    setEditingModule(null);
    void persistModules(
      nextAll,
      isNewModule
        ? `✨ Módulo "${cleanItem.title}" agregado a ${SUTZ_CATEGORY_META[cleanItem.category].title}.`
        : `💾 Módulo "${cleanItem.title}" actualizado.`
    );
  };

  const handleDeleteCustomModule = (mod: SutzModuleItem) => {
    if (!mod.isCustom) return;
    if (!window.confirm(`¿Eliminar el módulo personalizado "${mod.title}"?`)) return;
    const nextAll = allModules.filter((m) => m.id !== mod.id);
    void persistModules(nextAll, `🗑️ Módulo "${mod.title}" eliminado del catálogo.`);
  };

  const handleResetDefaultOrder = () => {
    if (!window.confirm('¿Restaurar el catálogo y orden predeterminado de Creatika, 100tek y LAB?')) return;
    void persistModules(DEFAULT_SUTZ_MODULES, '🔄 Catálogo Sutz restaurado al orden oficial.');
  };

  // KPIs
  const totalCount = allModules.length;
  const activeCount = allModules.filter((m) => m.enabled).length;
  const protectedCount = allModules.filter((m) => m.accessMode !== 'public').length;
  const mappedCount = allModules.filter((m) => Boolean(findMappedHex(m))).length;

  // Filtrado
  const visibleCategories: SutzModuleCategory[] =
    activeCategory === 'todos' ? SUTZ_CATEGORY_ORDER : [activeCategory];

  const matchesFilters = (m: SutzModuleItem) => {
    if (accessFilter !== 'all' && m.accessMode !== accessFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        m.title.toLowerCase().includes(q) ||
        m.code.toLowerCase().includes(q) ||
        m.route.toLowerCase().includes(q) ||
        m.description.toLowerCase().includes(q) ||
        m.tag.toLowerCase().includes(q)
      );
    }
    return true;
  };

  const handleSelectCategoryTab = (
    cat: CategoryFilter,
    e: React.MouseEvent<HTMLButtonElement>
  ) => {
    setActiveCategory(cat);
    e.currentTarget.scrollIntoView({
      behavior: 'smooth',
      inline: 'center',
      block: 'nearest',
    });
  };

  return (
    <div className="sutz-mod-manager animate-fade-in">
      {/* Cabecera */}
      <div className="sutz-mod-hero">
        <div className="sutz-mod-hero-left">
          <div className="sutz-mod-hero-icon">📦</div>
          <div>
            <h3 className="sutz-mod-hero-title">Gestor de Módulos Sutz por Categoría</h3>
            <p className="sutz-mod-hero-desc">
              Ordena, activa u oculta los módulos de <strong>Creatika</strong>, <strong>100tek</strong> y{' '}
              <strong>LAB</strong> desde un solo lugar, y define su regla de acceso (público, código escolar o cuenta) lista para automatización.
            </p>
          </div>
        </div>
        <div className="sutz-mod-hero-actions">
          <button
            type="button"
            className="sutz-mod-action-btn primary"
            onClick={() => handleOpenCreateModal()}
            disabled={savingModules}
          >
            <span>＋</span>
            <span>Nuevo Módulo</span>
          </button>
          <button
            type="button"
            className="sutz-mod-action-btn"
            onClick={() => setActiveAdminTab('sutz_access')}
          >
            <span>🔐</span>
            <span>Códigos & Telegram</span>
          </button>
          <button
            type="button"
            className="sutz-mod-action-btn"
            onClick={() => setActiveAdminTab('mapa')}
          >
            <span>🗺️</span>
            <span>Ir al Mapa</span>
          </button>
          <button
            type="button"
            className="sutz-mod-action-btn"
            onClick={handleResetDefaultOrder}
            disabled={savingModules}
            title="Restaurar orden y módulos base"
          >
            <span>🔄</span>
            <span>Restaurar Base</span>
          </button>
        </div>
      </div>

      {statusBanner && <div className="sutz-mod-toast">{statusBanner}</div>}

      {/* KPIs */}
      <div className="sutz-mod-kpis">
        <div className="sutz-mod-kpi">
          <div className="sutz-mod-kpi-icon">📦</div>
          <div>
            <div className="sutz-mod-kpi-val">{totalCount}</div>
            <div className="sutz-mod-kpi-label">Módulos Totales</div>
          </div>
        </div>
        <div className="sutz-mod-kpi">
          <div className="sutz-mod-kpi-icon" style={{ color: '#34d399' }}>🟢</div>
          <div>
            <div className="sutz-mod-kpi-val" style={{ color: '#34d399' }}>{activeCount}</div>
            <div className="sutz-mod-kpi-label">Activos y Visibles</div>
          </div>
        </div>
        <div className="sutz-mod-kpi">
          <div className="sutz-mod-kpi-icon" style={{ color: '#fbbf24' }}>🔑</div>
          <div>
            <div className="sutz-mod-kpi-val" style={{ color: '#fbbf24' }}>{protectedCount}</div>
            <div className="sutz-mod-kpi-label">Con Regla de Acceso</div>
          </div>
        </div>
        <div className="sutz-mod-kpi">
          <div className="sutz-mod-kpi-icon" style={{ color: '#38bdf8' }}>🗺️</div>
          <div>
            <div className="sutz-mod-kpi-val" style={{ color: '#38bdf8' }}>{mappedCount}</div>
            <div className="sutz-mod-kpi-label">Ubicados en Mapa</div>
          </div>
        </div>
      </div>

      {/* Pestañas de categoría + filtros */}
      <div className="sutz-mod-toolbar">
        <div className="sutz-mod-tabs-strip" role="tablist" aria-label="Categorías Sutz">
          <button
            type="button"
            role="tab"
            aria-selected={activeCategory === 'todos'}
            className={`sutz-mod-cat-tab ${activeCategory === 'todos' ? 'active' : ''}`}
            style={{ '--cat-accent': '#10b981' } as React.CSSProperties}
            onClick={(e) => handleSelectCategoryTab('todos', e)}
          >
            <span>🌐</span>
            <span>Todas las Categorías</span>
            <span className="sutz-mod-cat-count">{allModules.length}</span>
          </button>

          {SUTZ_CATEGORY_ORDER.map((catId) => {
            const meta = SUTZ_CATEGORY_META[catId];
            const count = allModules.filter((m) => m.category === catId).length;
            return (
              <button
                key={catId}
                type="button"
                role="tab"
                aria-selected={activeCategory === catId}
                className={`sutz-mod-cat-tab ${activeCategory === catId ? 'active' : ''}`}
                style={{ '--cat-accent': meta.accentColor } as React.CSSProperties}
                onClick={(e) => handleSelectCategoryTab(catId, e)}
              >
                <span>{meta.icon}</span>
                <span>{meta.title}</span>
                <span className="sutz-mod-cat-count">{count}</span>
              </button>
            );
          })}
        </div>

        <div className="sutz-mod-filters-row">
          <div className="sutz-mod-search">
            <span>🔍</span>
            <input
              type="text"
              placeholder="Buscar por nombre, código SUTZ-CODE o ruta..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <select
            className="sutz-mod-select"
            value={accessFilter}
            onChange={(e) => setAccessFilter(e.target.value as 'all' | SutzModuleAccessMode)}
            aria-label="Filtrar por tipo de acceso"
          >
            <option value="all">🔐 Todos los accesos</option>
            {(Object.keys(SUTZ_ACCESS_MODE_META) as SutzModuleAccessMode[]).map((mode) => (
              <option key={mode} value={mode}>
                {SUTZ_ACCESS_MODE_META[mode].icon} {SUTZ_ACCESS_MODE_META[mode].label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Secciones por categoría */}
      {visibleCategories.map((catId) => {
        const meta = SUTZ_CATEGORY_META[catId];
        const categoryAll = allModules
          .filter((m) => m.category === catId)
          .sort((a, b) => a.order - b.order);
        const filtered = categoryAll.filter(matchesFilters);

        return (
          <section key={catId} className="sutz-mod-category-section">
            <div className="sutz-mod-cat-header">
              <div>
                <div className="sutz-mod-cat-title-row">
                  <span style={{ fontSize: '1.35rem' }}>{meta.icon}</span>
                  <h4>{meta.title}</h4>
                  <span className="sutz-mod-cat-count">
                    {categoryAll.filter((m) => m.enabled).length}/{categoryAll.length} activos
                  </span>
                </div>
                <div className="sutz-mod-cat-tagline">{meta.tagline}</div>
              </div>

              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="sutz-mod-action-btn"
                  onClick={() => handleOpenCreateModal(catId)}
                >
                  ＋ Agregar a {meta.title}
                </button>
                <a
                  href={meta.hubRoute}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="sutz-mod-action-btn"
                >
                  Ver Hub ↗
                </a>
              </div>
            </div>

            {filtered.length === 0 ? (
              <div style={{ color: '#94a3b8', fontSize: '0.88rem', padding: '12px 4px' }}>
                No hay módulos en {meta.title} que coincidan con el filtro actual.
              </div>
            ) : (
              <div className="sutz-mod-list">
                {filtered.map((mod) => {
                  const indexInCategory = categoryAll.findIndex((item) => item.id === mod.id);
                  const isFirst = indexInCategory <= 0;
                  const isLast = indexInCategory >= categoryAll.length - 1;
                  const mappedHex = findMappedHex(mod);
                  const accessInfo = SUTZ_ACCESS_MODE_META[mod.accessMode || 'public'];

                  return (
                    <div
                      key={mod.id}
                      className={`sutz-mod-row ${mod.enabled ? '' : 'is-disabled'}`}
                      style={{ '--mod-accent': mod.accentColor } as React.CSSProperties}
                    >
                      {/* Orden */}
                      <div className="sutz-mod-order-col">
                        <span className="sutz-mod-order-num">#{mod.order}</span>
                        <div className="sutz-mod-order-btns">
                          <button
                            type="button"
                            className="sutz-mod-icon-btn"
                            disabled={isFirst || savingModules}
                            onClick={() => handleMoveModule(mod, 'up')}
                            title="Subir prioridad en la categoría"
                            aria-label={`Subir ${mod.title}`}
                          >
                            ↑
                          </button>
                          <button
                            type="button"
                            className="sutz-mod-icon-btn"
                            disabled={isLast || savingModules}
                            onClick={() => handleMoveModule(mod, 'down')}
                            title="Bajar prioridad en la categoría"
                            aria-label={`Bajar ${mod.title}`}
                          >
                            ↓
                          </button>
                        </div>
                      </div>

                      {/* Info principal */}
                      <div className="sutz-mod-info">
                        <div className="sutz-mod-title-line">
                          <span className="sutz-mod-emoji">{mod.icon}</span>
                          <span className="sutz-mod-name">{mod.title}</span>
                          <span className="sutz-mod-code">{mod.code}</span>
                          {mod.isCustom && (
                            <span className="sutz-mod-code" style={{ color: '#fbbf24', borderColor: 'rgba(245,158,11,0.4)' }}>
                              Personalizado
                            </span>
                          )}
                        </div>
                        <p className="sutz-mod-desc">{mod.description}</p>
                        <div className="sutz-mod-meta-line">
                          <span className="sutz-mod-route-chip">{mod.route}</span>
                          <span className={`sutz-mod-map-pill ${mappedHex ? 'mapped' : 'unmapped'}`}>
                            {mappedHex
                              ? `🟢 En Mapa (${mappedHex.row}, ${mappedHex.col})`
                              : '⚪ Sin hexágono asignado'}
                          </span>
                        </div>
                      </div>

                      {/* Controles rápidos */}
                      <div className="sutz-mod-controls">
                        <select
                          className={`sutz-mod-access-select tone-${accessInfo.tone}`}
                          value={mod.accessMode || 'public'}
                          disabled={savingModules}
                          onChange={(e) =>
                            handleAccessModeChange(mod, e.target.value as SutzModuleAccessMode)
                          }
                          title={accessInfo.description}
                          aria-label={`Regla de acceso para ${mod.title}`}
                        >
                          {(Object.keys(SUTZ_ACCESS_MODE_META) as SutzModuleAccessMode[]).map((mode) => (
                            <option key={mode} value={mode}>
                              {SUTZ_ACCESS_MODE_META[mode].icon} {SUTZ_ACCESS_MODE_META[mode].shortLabel}
                            </option>
                          ))}
                        </select>

                        <button
                          type="button"
                          className={`sutz-mod-toggle-btn ${mod.enabled ? 'is-on' : 'is-off'}`}
                          disabled={savingModules}
                          onClick={() => handleToggleEnabled(mod)}
                          title={mod.enabled ? 'Ocultar módulo' : 'Activar módulo'}
                        >
                          {mod.enabled ? '🟢 Activo' : '⚪ Oculto'}
                        </button>

                        <button
                          type="button"
                          className="sutz-mod-action-btn"
                          onClick={() => handleOpenEditModal(mod)}
                          title="Editar nombre, ícono, ruta o descripción"
                        >
                          ✏️ Editar
                        </button>

                        <a
                          href={mod.route}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="sutz-mod-action-btn"
                          title="Abrir módulo en nueva pestaña"
                        >
                          ↗
                        </a>

                        {mod.isCustom && (
                          <button
                            type="button"
                            className="sutz-mod-action-btn danger"
                            onClick={() => handleDeleteCustomModule(mod)}
                            title="Eliminar módulo personalizado"
                          >
                            🗑️
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        );
      })}

      {/* Modal de Edición / Creación */}
      {editingModule && (
        <div className="sutz-mod-modal-overlay" onClick={() => setEditingModule(null)}>
          <form
            className="sutz-mod-modal"
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSaveModal}
          >
            <div className="sutz-mod-modal-header">
              <h3>{isNewModule ? '✨ Agregar Nuevo Módulo a Sutz' : `✏️ Editar: ${editingModule.title}`}</h3>
              <button
                type="button"
                className="sutz-mod-close-btn"
                onClick={() => setEditingModule(null)}
                aria-label="Cerrar"
              >
                ✕
              </button>
            </div>

            <div className="sutz-mod-form-grid">
              <div className="sutz-mod-field">
                <label>Categoría Sutz</label>
                <select
                  value={editingModule.category}
                  onChange={(e) =>
                    setEditingModule({
                      ...editingModule,
                      category: e.target.value as SutzModuleCategory,
                    })
                  }
                >
                  {SUTZ_CATEGORY_ORDER.map((catId) => (
                    <option key={catId} value={catId}>
                      {SUTZ_CATEGORY_META[catId].icon} {SUTZ_CATEGORY_META[catId].title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sutz-mod-field">
                <label>Código SUTZ-CODE</label>
                <input
                  type="text"
                  required
                  value={editingModule.code}
                  onChange={(e) => setEditingModule({ ...editingModule, code: e.target.value })}
                  placeholder="CRK-NUEVO-C01"
                />
              </div>

              <div className="sutz-mod-field">
                <label>Título del Módulo</label>
                <input
                  type="text"
                  required
                  value={editingModule.title}
                  onChange={(e) => setEditingModule({ ...editingModule, title: e.target.value })}
                  placeholder="Ej: Taller de Cómic"
                />
              </div>

              <div className="sutz-mod-field">
                <label>Ícono (Emoji)</label>
                <input
                  type="text"
                  value={editingModule.icon}
                  onChange={(e) => setEditingModule({ ...editingModule, icon: e.target.value })}
                  placeholder="✨"
                />
              </div>

              <div className="sutz-mod-field">
                <label>Ruta Interna o URL</label>
                <input
                  type="text"
                  required
                  value={editingModule.route}
                  onChange={(e) => setEditingModule({ ...editingModule, route: e.target.value })}
                  placeholder="/creatika/mi-modulo"
                />
              </div>

              <div className="sutz-mod-field">
                <label>Regla de Acceso (Prioridad por Código)</label>
                <select
                  value={editingModule.accessMode}
                  onChange={(e) =>
                    setEditingModule({
                      ...editingModule,
                      accessMode: e.target.value as SutzModuleAccessMode,
                    })
                  }
                >
                  {(Object.keys(SUTZ_ACCESS_MODE_META) as SutzModuleAccessMode[]).map((mode) => (
                    <option key={mode} value={mode}>
                      {SUTZ_ACCESS_MODE_META[mode].icon} {SUTZ_ACCESS_MODE_META[mode].label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sutz-mod-field">
                <label>Etiqueta Superior (Tag)</label>
                <input
                  type="text"
                  value={editingModule.tag}
                  onChange={(e) => setEditingModule({ ...editingModule, tag: e.target.value })}
                  placeholder="ARTE VISUAL"
                />
              </div>

              <div className="sutz-mod-field">
                <label>Subtítulo / Badge</label>
                <input
                  type="text"
                  value={editingModule.badge}
                  onChange={(e) => setEditingModule({ ...editingModule, badge: e.target.value })}
                  placeholder="Laboratorio Interactivo"
                />
              </div>

              <div className="sutz-mod-field full">
                <label>Descripción Pedagógica</label>
                <textarea
                  rows={3}
                  value={editingModule.description}
                  onChange={(e) =>
                    setEditingModule({ ...editingModule, description: e.target.value })
                  }
                  placeholder="Describe brevemente qué aprenderán o practicarán en este módulo..."
                />
              </div>

              <div className="sutz-mod-field full">
                <label>Nota de Acceso (Opcional — para Fase 2)</label>
                <input
                  type="text"
                  value={editingModule.accessNote || ''}
                  onChange={(e) =>
                    setEditingModule({ ...editingModule, accessNote: e.target.value })
                  }
                  placeholder="Ej: Incluido en Paquete Escolar Creatika 2026"
                />
              </div>
            </div>

            <div className="sutz-mod-modal-footer">
              <button
                type="button"
                className="sutz-mod-action-btn"
                onClick={() => setEditingModule(null)}
              >
                Cancelar
              </button>
              <button type="submit" className="sutz-mod-action-btn primary" disabled={savingModules}>
                💾 {isNewModule ? 'Crear Módulo' : 'Guardar Cambios'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
