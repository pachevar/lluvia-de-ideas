import type {
  SutzModuleAccessMode,
  SutzModuleCategory,
  SutzModuleItem,
} from '../types';

export interface SutzCategoryMeta {
  id: SutzModuleCategory;
  title: string;
  shortLabel: string;
  icon: string;
  tagline: string;
  accentColor: string;
  codePrefix: 'CRK' | 'TEK' | 'LAB';
  hubRoute: string;
}

export const SUTZ_CATEGORY_META: Record<SutzModuleCategory, SutzCategoryMeta> = {
  creatika: {
    id: 'creatika',
    title: 'Creatika',
    shortLabel: 'Creatika',
    icon: '✨',
    tagline: 'Artes, narrativa, expresión y humanidades',
    accentColor: '#ec4899',
    codePrefix: 'CRK',
    hubRoute: '/creatika',
  },
  '100tek': {
    id: '100tek',
    title: '100tek',
    shortLabel: '100tek',
    icon: '⚡',
    tagline: 'Ciencia, lógica, anatomía y simuladores STEM',
    accentColor: '#f59e0b',
    codePrefix: 'TEK',
    hubRoute: '/100tek/secuencias-numericas',
  },
  lab: {
    id: 'lab',
    title: 'LAB',
    shortLabel: 'LAB',
    icon: '🧪',
    tagline: 'Prácticas pedagógicas, talleres y formación docente',
    accentColor: '#0ea5e9',
    codePrefix: 'LAB',
    hubRoute: '/laboratorios',
  },
};

export const SUTZ_CATEGORY_ORDER: SutzModuleCategory[] = ['creatika', '100tek', 'lab'];

export const SUTZ_ACCESS_MODE_META: Record<
  SutzModuleAccessMode,
  { label: string; shortLabel: string; icon: string; tone: 'success' | 'challenge' | 'guide' | 'wisdom'; description: string }
> = {
  public: {
    label: 'Público (Libre)',
    shortLabel: 'Público',
    icon: '🌐',
    tone: 'success',
    description: 'Cualquier visitante puede entrar sin código ni cuenta.',
  },
  code: {
    label: 'Por Código Escolar',
    shortLabel: 'Código',
    icon: '🔑',
    tone: 'challenge',
    description: 'Requiere un código de acceso vigente (prioritario para colegios y packs).',
  },
  code_or_account: {
    label: 'Código o Cuenta Autorizada',
    shortLabel: 'Código / Cuenta',
    icon: '🔑👤',
    tone: 'challenge',
    description: 'Permite ingresar mediante código escolar o sesión autorizada.',
  },
  account: {
    label: 'Solo con Cuenta',
    shortLabel: 'Cuenta',
    icon: '👤',
    tone: 'guide',
    description: 'Requiere iniciar sesión con cuenta estudiantil o docente.',
  },
  teacher_only: {
    label: 'Exclusivo Docentes',
    shortLabel: 'Docentes',
    icon: '🍎',
    tone: 'wisdom',
    description: 'Reservado únicamente para cuentas o códigos con rol docente.',
  },
};

export const DEFAULT_SUTZ_MODULES: SutzModuleItem[] = [
  // =========================================================================
  // ✨ CREATIKA (Artes, Narrativa, Expresión y Humanidades)
  // =========================================================================
  {
    id: 'maquina-de-cuentos',
    code: 'CRK-STORY-C01',
    category: 'creatika',
    order: 1,
    enabled: true,
    title: 'Máquina de Cuentos',
    badge: 'Generador Narrativo',
    tag: 'ESCRITURA CREATIVA',
    description: 'Activa los carretes mágicos para combinar personajes, entornos, conflictos y atmósferas fantásticas.',
    icon: '🎰',
    route: '/creatika/maquina-de-cuentos',
    accentColor: '#f43f5e',
    gradient: 'linear-gradient(135deg, rgba(244,63,94,0.2) 0%, rgba(225,29,72,0.05) 100%)',
    accessMode: 'public',
  },
  {
    id: 'taller-de-expresion',
    code: 'CRK-EXPRESION-C01',
    category: 'creatika',
    order: 2,
    enabled: true,
    title: 'Taller de Expresión',
    badge: 'Escritura, Voz & Lectura',
    tag: 'ORATORIA & ESCRITURA',
    description: 'Taller interactivo: mostrar vs. contar, modulación de voz, partitura de lectura expresiva, dicción, improvisación y respiración.',
    icon: '🎙️',
    route: '/creatika/taller-de-expresion',
    accentColor: '#818cf8',
    gradient: 'linear-gradient(135deg, rgba(129,140,248,0.2) 0%, rgba(79,70,229,0.05) 100%)',
    accessMode: 'public',
  },
  {
    id: 'teoria-del-color',
    code: 'CRK-COLOR-C01',
    category: 'creatika',
    order: 3,
    enabled: true,
    title: 'Teoría del Color',
    badge: 'Laboratorio Cromático',
    tag: 'ARTE VISUAL',
    description: 'Explora la rueda cromática interactiva, mezclas RGB/CMYK, armonías complementarias y contraste visual.',
    icon: '🎨',
    route: '/creatika/teoria-del-color',
    accentColor: '#ec4899',
    gradient: 'linear-gradient(135deg, rgba(236,72,153,0.2) 0%, rgba(190,24,93,0.05) 100%)',
    accessMode: 'public',
  },
  {
    id: 'creacion-personajes',
    code: 'CRK-CREACION-C01',
    category: 'creatika',
    order: 4,
    enabled: true,
    title: 'Creación de Personajes',
    badge: 'Arquetipos, Neurociencia & Imagen',
    tag: 'NARRATIVA & NEURODISEÑO',
    description: 'Explora arquetipos universales, la neurociencia de la empatía, modulador 3D de dimensiones y forja de cromos con imágenes personalizadas.',
    icon: '🎭',
    route: '/creatika/creacion-de-personajes',
    accentColor: '#a855f7',
    gradient: 'linear-gradient(135deg, rgba(168,85,247,0.2) 0%, rgba(126,34,206,0.05) 100%)',
    accessMode: 'public',
  },
  {
    id: 'gran-galeria',
    code: 'CRK-GALERIA-C01',
    category: 'creatika',
    order: 5,
    enabled: true,
    title: 'Gran Galería',
    badge: 'Pergamino & Museo',
    tag: 'ARTE & LITERATURA',
    description: 'Exhibición de honor con el Códice del Escriba, relatos estudiantiles, pinacoteca virtual y mediateca escolar.',
    icon: '🏛️',
    route: '/gran-galeria',
    accentColor: '#ec4899',
    gradient: 'linear-gradient(135deg, rgba(236,72,153,0.2) 0%, rgba(168,85,247,0.05) 100%)',
    accessMode: 'public',
  },
  {
    id: 'codigo-docente',
    code: 'CRK-DOCENTE-C01',
    category: 'creatika',
    order: 6,
    enabled: true,
    title: 'Código Docente',
    badge: 'Competencias Pedagógicas',
    tag: 'MANIFIESTO EDUCADOR',
    description: 'Marco interactivo de competencias, ética profesional e innovación metodológica para el maestro contemporáneo.',
    icon: '📜',
    route: '/creatika/codigo-docente',
    accentColor: '#38bdf8',
    gradient: 'linear-gradient(135deg, rgba(56,189,248,0.2) 0%, rgba(2,132,199,0.05) 100%)',
    accessMode: 'public',
  },
  {
    id: 'codigo-estudiante',
    code: 'CRK-ESTUDIANTE-C01',
    category: 'creatika',
    order: 7,
    enabled: true,
    title: 'Código del Estudiante',
    badge: 'Valores & Autonomía',
    tag: 'DESARROLLO INTEGRAL',
    description: 'Guía de principios, pensamiento reflexivo, responsabilidad y curiosidad para estudiantes transformadores.',
    icon: '🎓',
    route: '/creatika/codigo-estudiante',
    accentColor: '#10b981',
    gradient: 'linear-gradient(135deg, rgba(16,185,129,0.2) 0%, rgba(5,150,105,0.05) 100%)',
    accessMode: 'public',
  },
  {
    id: 'emprendimiento-en-el-aula',
    code: 'CRK-EMPRENDIMIENTO-C01',
    category: 'creatika',
    order: 8,
    enabled: true,
    title: 'Emprendiendo en el Aula',
    badge: 'Módulo 8 · Habilidades & Producto',
    tag: 'EMPRENDIMIENTO ESCOLAR',
    description: 'Herramientas prácticas para las 5 habilidades clave (pensamiento crítico, liderazgo, logro, resiliencia y vocación) y taller de producto de aula.',
    icon: '🚀',
    route: '/creatika/emprendimiento-en-el-aula',
    accentColor: '#f59e0b',
    gradient: 'linear-gradient(135deg, rgba(245,158,11,0.22) 0%, rgba(217,119,6,0.05) 100%)',
    accessMode: 'public',
  },
  {
    id: 'arte-terapia',
    code: 'CRK-ARTETERAPIA-C01',
    category: 'creatika',
    order: 9,
    enabled: true,
    title: 'NeuroArte Lab · Arte Terapia',
    badge: 'Módulo 4 · ETC & Neurodiseño HSL',
    tag: 'ARTE TERAPIA & PSICOPEDAGOGÍA',
    description: 'Contención emocional en el aula con modelo ETC, respiración 4-4-6, termómetro cromático, lienzo terapéutico tipo mandala y gamificación XP.',
    icon: '🪷',
    route: '/creatika/arte-terapia',
    accentColor: '#10b981',
    gradient: 'linear-gradient(135deg, rgba(16,185,129,0.2) 0%, rgba(56,189,248,0.08) 100%)',
    accessMode: 'public',
  },
  {
    id: 'calendario-maya',
    code: 'CRK-CALENDARIO-C01',
    category: 'creatika',
    order: 10,
    enabled: true,
    title: "Cholq'ij Lab · Calendario Maya",
    badge: "Tzolk'in K'iche' · 13×20",
    tag: 'COSMOVISIÓN & MATEMÁTICA MAYA',
    description: 'Calculadora mecánica animada del Cholq’ij (13 energías × 20 nahuales), Haab’, Cuenta Larga, enciclopedia de Nahuales y desafío gamificado.',
    icon: '☀️',
    route: '/creatika/calendario-maya',
    accentColor: '#fbbf24',
    gradient: 'linear-gradient(135deg, rgba(251,191,36,0.22) 0%, rgba(234,88,12,0.08) 100%)',
    accessMode: 'public',
  },
  {
    id: 'teatro-escolar',
    code: 'CRK-TEATRO-C01',
    category: 'creatika',
    order: 11,
    enabled: true,
    title: 'Escena Lab · Teatro Escolar',
    badge: '6 Fases · Ejercicios · Elenco',
    tag: 'ARTES ESCÉNICAS & MONTAJE',
    description: 'Estudio interactivo para montar obras escolares: termómetro escénico, ruta de 6 fases con checklist, laboratorio con cronómetro y respiración 4-4-4.',
    icon: '🎭',
    route: '/creatika/teatro',
    accentColor: '#be123c',
    gradient: 'linear-gradient(135deg, rgba(190,18,60,0.22) 0%, rgba(217,119,6,0.08) 100%)',
    accessMode: 'public',
  },
  {
    id: 'construyendo-el-personaje',
    code: 'CRK-PERSONAJE-C01',
    category: 'creatika',
    order: 12,
    enabled: false,
    title: 'El Viaje del Héroe (Taller Guiado)',
    badge: 'Arquetipos & Guion',
    tag: 'NARRATIVA CLÁSICA',
    description: 'Taller paso a paso para estructurar el Viaje del Héroe, dilemas morales y arquetipos narrativos.',
    icon: '🦸',
    route: '/creatika/construyendo-el-personaje',
    accentColor: '#6366f1',
    gradient: 'linear-gradient(135deg, rgba(99,102,241,0.2) 0%, rgba(79,70,229,0.05) 100%)',
    accessMode: 'public',
  },

  // =========================================================================
  // ⚡ 100TEK (Ciencia, Lógica, Anatomía y Simuladores STEM)
  // =========================================================================
  {
    id: 'secuencias-numericas',
    code: 'TEK-SECUENCIAS-C01',
    category: '100tek',
    order: 1,
    enabled: true,
    title: 'Secuencias Numéricas',
    badge: 'Lógica & Álgebra',
    tag: 'MATEMÁTICA INTERACTIVA',
    description: 'Entorno de desafíos progresivos de series aritméticas, geométricas, Fibonacci y patrones algebraicos.',
    icon: '🔢',
    route: '/100tek/secuencias-numericas',
    accentColor: '#f59e0b',
    gradient: 'linear-gradient(135deg, rgba(245,158,11,0.2) 0%, rgba(217,119,6,0.06) 100%)',
    accessMode: 'public',
  },
  {
    id: 'sistema-solar',
    code: 'TEK-SOLAR-C01',
    category: '100tek',
    order: 2,
    enabled: true,
    title: 'Sistema Solar 3D',
    badge: 'Simulador Astronómico',
    tag: 'ASTRONOMÍA & FÍSICA 3D',
    description: 'Simulación gravitacional y cinemática en 3D con planetas, lunas, órbitas relativas y misiones espaciales.',
    icon: '🪐',
    route: '/100tek/sistema-solar',
    accentColor: '#38bdf8',
    gradient: 'linear-gradient(135deg, rgba(56,189,248,0.2) 0%, rgba(2,132,199,0.06) 100%)',
    accessMode: 'public',
  },
  {
    id: 'atlas-anatomia',
    code: 'TEK-ATLAS-C01',
    category: '100tek',
    order: 3,
    enabled: true,
    title: 'Cuerpo Humano Virtual 3D',
    badge: 'Atlas Anatómico 3D',
    tag: 'BIOLOGÍA & SALUD',
    description: 'Atlas anatómico interactivo en 3D en tiempo real con disección por capas, sistemas orgánicos y exploración clínica.',
    icon: '🫀',
    route: '/atlas',
    accentColor: '#ef4444',
    gradient: 'linear-gradient(135deg, rgba(239,68,68,0.2) 0%, rgba(185,28,28,0.06) 100%)',
    accessMode: 'public',
  },
  {
    id: 'minecraft-educativo',
    code: 'TEK-MINECRAFT-C01',
    category: '100tek',
    order: 4,
    enabled: true,
    title: 'Servidor Minecraft Educativo',
    badge: 'Mundo Cooperativo 3D',
    tag: 'ARQUITECTURA & STEM',
    description: 'Mundo cooperativo multijugador enfocado en arquitectura bioclimática y desafíos matemáticos espaciales.',
    icon: '⚔️',
    route: 'https://mc.lluviadeideaseditorial.com/',
    accentColor: '#22c55e',
    gradient: 'linear-gradient(135deg, rgba(34,197,94,0.2) 0%, rgba(21,128,61,0.06) 100%)',
    accessMode: 'code',
  },

  // =========================================================================
  // 🧪 LAB (Prácticas Pedagógicas, Talleres y Formación)
  // =========================================================================
  {
    id: 'laboratorios-home',
    code: 'LAB-HOME-C01',
    category: 'lab',
    order: 1,
    enabled: true,
    title: 'Laboratorios Pedagógicos Formativos',
    badge: 'Centro de Formación',
    tag: 'TALLERES & METODOLOGÍAS',
    description: 'Centro de formación integral para docentes y estudiantes con 10 módulos metodológicos en artes, narrativa y gamificación.',
    icon: '🧪',
    route: '/laboratorios',
    accentColor: '#0ea5e9',
    gradient: 'linear-gradient(135deg, rgba(14,165,233,0.2) 0%, rgba(2,132,199,0.06) 100%)',
    accessMode: 'public',
  },
  {
    id: 'lab-animacion',
    code: 'LAB-ANIMACION-C01',
    category: 'lab',
    order: 2,
    enabled: true,
    title: 'LAB Animación Educativa',
    badge: 'Producción Audiovisual',
    tag: 'STOP-MOTION & TRANSMEDIA',
    description: 'Taller de producción audiovisual escolar, guión técnico, stop-motion y narrativas transmedia.',
    icon: '🎬',
    route: '/animacion-educativa',
    accentColor: '#38bdf8',
    gradient: 'linear-gradient(135deg, rgba(56,189,248,0.2) 0%, rgba(3,105,161,0.06) 100%)',
    accessMode: 'public',
  },
  {
    id: 'lab-robotica',
    code: 'LAB-ROBOTICA-C01',
    category: 'lab',
    order: 3,
    enabled: true,
    title: 'LAB Robótica Educativa',
    badge: 'Electrónica & STEAM',
    tag: 'ROBÓTICA PRÁCTICA',
    description: 'Laboratorio de electrónica básica, sensores, actuadores y robótica con materiales accesibles.',
    icon: '🤖',
    route: '/robotica-educativa',
    accentColor: '#14b8a6',
    gradient: 'linear-gradient(135deg, rgba(20,184,166,0.2) 0%, rgba(15,118,110,0.06) 100%)',
    accessMode: 'public',
  },
  {
    id: 'lab-cientifico',
    code: 'LAB-CIENTIFICO-C01',
    category: 'lab',
    order: 4,
    enabled: true,
    title: 'LAB Pensamiento Científico',
    badge: 'Método Empírico',
    tag: 'EXPERIMENTACIÓN',
    description: 'Guía de formulación de hipótesis, experimentación rigurosa y divulgación científica escolar.',
    icon: '💡',
    route: '/pensamiento-cientifico',
    accentColor: '#f59e0b',
    gradient: 'linear-gradient(135deg, rgba(245,158,11,0.2) 0%, rgba(180,83,9,0.06) 100%)',
    accessMode: 'public',
  },
];

/**
 * Fusiona los módulos guardados en Firestore con el catálogo base oficial:
 * - Mantiene orden, estado, textos y reglas de acceso guardadas por Gerencia.
 * - Agrega automáticamente módulos nuevos añadidos en código sin perder personalizaciones.
 * - Conserva módulos personalizados creados desde Gerencia (`isCustom: true`).
 */
export function mergeSutzModules(saved?: SutzModuleItem[] | null): SutzModuleItem[] {
  if (!Array.isArray(saved) || saved.length === 0) {
    return DEFAULT_SUTZ_MODULES.map((m) => ({ ...m }));
  }

  const savedById = new Map<string, SutzModuleItem>();
  saved.forEach((item) => {
    if (item && item.id) {
      savedById.set(item.id, item);
    }
  });

  const merged: SutzModuleItem[] = DEFAULT_SUTZ_MODULES.map((def) => {
    const existing = savedById.get(def.id);
    if (!existing) return { ...def };
    return {
      ...def,
      ...existing,
      accessMode: existing.accessMode || def.accessMode || 'public',
    };
  });

  const defaultIds = new Set(DEFAULT_SUTZ_MODULES.map((d) => d.id));
  saved.forEach((item) => {
    if (item && item.id && !defaultIds.has(item.id)) {
      merged.push({
        ...item,
        accessMode: item.accessMode || 'public',
      });
    }
  });

  return normalizeCategoryOrders(merged);
}

/**
 * Normaliza los números `order` (1..N) dentro de cada categoría sin alterar el orden relativo.
 */
export function normalizeCategoryOrders(modules: SutzModuleItem[]): SutzModuleItem[] {
  const byCategory: Record<SutzModuleCategory, SutzModuleItem[]> = {
    creatika: [],
    '100tek': [],
    lab: [],
  };

  modules.forEach((m) => {
    if (byCategory[m.category]) {
      byCategory[m.category].push({ ...m });
    }
  });

  const result: SutzModuleItem[] = [];
  SUTZ_CATEGORY_ORDER.forEach((cat) => {
    byCategory[cat]
      .sort((a, b) => (a.order ?? 999) - (b.order ?? 999))
      .forEach((item, idx) => {
        result.push({ ...item, order: idx + 1 });
      });
  });

  return result;
}

export function getModulesByCategory(
  modules: SutzModuleItem[] | undefined,
  category: SutzModuleCategory,
  onlyEnabled = false
): SutzModuleItem[] {
  const source = mergeSutzModules(modules);
  return source
    .filter((m) => m.category === category && (!onlyEnabled || m.enabled))
    .sort((a, b) => a.order - b.order);
}
