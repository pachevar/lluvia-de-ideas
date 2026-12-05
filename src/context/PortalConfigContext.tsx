import React, { createContext, useContext, useState, useEffect } from 'react';
import { deleteField, doc, onSnapshot, setDoc } from 'firebase/firestore';
import { db } from '../firebase';
import type { PortalConfig, TiendaConfig, CustomHexagon, BookCollectionConfig, MercadoProductConfig, MercadoCategoryConfig, GranGaleriaConfig, SutzModuleItem } from '../types';
import { generateDefaultTechTree } from '../utils/techTreeUtils';
import { CONTACT } from '../constants';
import { subscribeArchetypeAssets } from '../services/archetypeAssetsService';
import { DEFAULT_SUTZ_MODULES, mergeSutzModules } from '../config/sutzModulesCatalog';
import {
  DEFAULT_GRAN_GALERIA,
  LEGACY_FICTIONAL_CONTEST_IDS,
  OFFICIAL_SUTZ_CONTEST,
} from '../data/defaultGranGaleriaData';

function normalizeGranGaleriaContests(galeria: GranGaleriaConfig): GranGaleriaConfig {
  const rawContests = Array.isArray(galeria.contests) ? galeria.contests : [];
  const cleaned = rawContests.filter((c) => !LEGACY_FICTIONAL_CONTEST_IDS.includes(c.id));
  return {
    ...galeria,
    contests: cleaned.length > 0 ? cleaned : [OFFICIAL_SUTZ_CONTEST],
  };
}
import { shrinkBase64Image } from '../utils/imageUpload';

function isLegacyBingoHex(hex: CustomHexagon): boolean {
  const code = (hex.code || '').toUpperCase();
  const title = (hex.title || '').toLowerCase();
  const target = (hex.action?.target || '').toLowerCase();
  return (
    code === 'MKT-BINGO-C01' ||
    code === 'MKT-BOLETOS-C01' ||
    title.includes('bingo') ||
    target.includes('/bingo') ||
    target.includes('/boletos')
  );
}

function sanitizeLegacyBingoHexes(hexes: CustomHexagon[]): { cleaned: CustomHexagon[]; removed: boolean } {
  const cleaned = hexes.filter((h) => !isLegacyBingoHex(h));
  return { cleaned, removed: cleaned.length !== hexes.length };
}

interface PortalConfigContextProps {
  config: PortalConfig;
  loading: boolean;
  saveConfigToFirestore: (newConfig: PortalConfig) => Promise<void>;
  saveSutzMapToFirestore: (newMap: CustomHexagon[]) => Promise<void>;
  saveSutzModulesToFirestore: (modules: SutzModuleItem[]) => Promise<void>;
  saveMercadoCollectionsToFirestore: (collections: BookCollectionConfig[]) => Promise<void>;
  saveMercadoProductsToFirestore: (products: MercadoProductConfig[]) => Promise<void>;
  saveMercadoCategoriesToFirestore: (categories: MercadoCategoryConfig[]) => Promise<void>;
  saveGranGaleriaToFirestore: (granGaleria: GranGaleriaConfig) => Promise<void>;
  resetConfigToFirestore: () => Promise<void>;
}

export const DEFAULT_CONFIG: PortalConfig = {
  hero: {
    slogan: "jugamos para aprender, aprendemos para crear"
  },
  minecraft: {
    ip: "mc.lluviadeideaseditorial.com",
    url: "https://mc.lluviadeideaseditorial.com/"
  },
  stories: [
    {
      id: "camazotz",
      title: "Camazotz (El Dios Murciélago)",
      role: "Señor de la Noche y la Muerte en Xibalbá",
      summary: "En la cosmología maya y el libro sagrado del Popol Vuh, Camazotz es un temible dios murciélago asociado con la oscuridad, la noche y el sacrificio. Habita en Zotzilha (la Casa de los Murciélagos) en el inframundo de Xibalbá. Cuando los gemelos héroes, Hunahpú e Ixbalanqué, tuvieron que pernoctar en este lúgubre recinto, Hunahpú asomó su cabeza para comprobar si ya amanecía y fue decapitado por el veloz vuelo de Camazotz, quien llevó su cabeza al juego de pelota para regocijo de los señores de Xibalbá."
    },
    {
      id: "ixkik",
      title: "Ixkik (Luna de Sangre)",
      role: "Madre de los Gemelos Héroes del Popol Vuh",
      summary: "Ixkik, hija del señor de Xibalbá Cuchumaquic, es una figura de audacia femenina y maternidad mística. Atraída por la prohibición, se acercó al árbol de morro donde colgaba la cabeza de Hun-Hunahpú. La calavera escupió en su palma y le concedió la descendencia de los héroes gemelos. Acusada de deshonra en el inframundo, esquivó a sus verdugos entregándoles un corazón falso hecho de savia roja y ascendió a la superficie de la tierra para ganarse la confianza de Ixmukané y proteger a sus hijos."
    },
    {
      id: "ixmukanne",
      title: "Ixmukané (La Abuela Creadora)",
      role: "Diosa Primordial del Maíz y Adivina Sagrada",
      summary: "Ixmukané (también llamada Xmucané) es la abuela divina, sabia y tejedora del destino de la creación en el Popol Vuh. Junto a su consorte Ixpiyacoc, participó en los tres intentos de creación del universo. Es ella quien mole la mazorca de maíz amarillo y blanco nueve veces para moldear la carne y la sangre de los primeros cuatro hombres de maíz verdaderos. Su sabiduría espiritual guía a las generaciones y representa la conexión con las raíces de la tierra."
    },
    {
      id: "juracan",
      title: "Juracán (El Corazón del Cielo)",
      role: "Dios Primordial de las Tormentas, el Viento y el Fuego",
      summary: "Juracán (U K'ux Kaj, el Corazón del Cielo) es el dios creador del viento y las tormentas en el Popol Vuh. Su soplo cósmico y su relámpago dieron el impulso inicial para moldear la geografía terrestre y las aguas primordiales. Desató el gran diluvio que castigó a los hombres de madera en la segunda creación por su falta de memoria e ingratitud. Su nombre ha trascendido el tiempo dando origen al término lingüístico moderno 'huracán'."
    },
    {
      id: "ququmatz",
      title: "Ququmatz (La Serpiente Emplumada)",
      role: "Dios Soberano de la Sabiduría, el Agua y el Viento",
      summary: "Ququmatz es el dios creador representado como la Serpiente Emplumada de plumas verdes y azules resplandecientes. En el Popol Vuh, se une a Tepeu y Juracán para diseñar y dar vida al mundo habitado. Es una deidad con facultades chamánicas excepcionales: capaz de descender al inframundo, transformarse en jaguar, águila o serpiente de cascabel, y ascender a los cielos. Simboliza la perfecta armonía entre el conocimiento celestial y la fuerza de la tierra."
    }
  ],
  gateways: {
    labDesc: "¡Conviértete en un experto en herramientas pedagógicas de vanguardia! Explora metodologías activas a través del arte, el teatro, la gamificación y el diseño sostenible para transformar tu aula.",
    casaDesc: "Una antigua mansión embrujada esconde los relatos del Sombrerón, la Siguanaba y el Cadejo. Recorre cada habitación, resuelve los acertijos cifrados con astucia y libera los mitos de Guatemala."
  },
  laboratorios: {
    intro: "¡Conviértete en un experto en herramientas de vanguardia para hacer de tu clase un lugar innovador, dinámico y creativo! Explora nuestros 10 módulos formativos diseñados para transformar la práctica docente y cautivar a tus estudiantes a través de experiencias de aprendizaje basadas en la narrativa, el juego y la expresión artística.",
    modules: [
      {
        id: 1,
        title: "Máquina de Cuentos",
        icon: "🎭",
        competency: "Diseña estrategias lúdicas para el desbloqueo creativo y la estructuración espontánea de relatos en el aula.",
        skills: ["Fluidez e imaginación narrativa", "Agilidad mental", "Pensamiento asociativo", "Capacidad para guiar a los alumnos en la superación del 'miedo a la hoja en blanco'"],
        date: "Viernes, 12 de Junio",
        time: "2:00 PM a 5:00 PM",
        location: "Lugar céntrico por confirmar",
        type: "Presencial"
      },
      {
        id: 2,
        title: "Creación de Personajes e Historias (El Viaje del Héroe)",
        icon: "🗺️",
        competency: "Aplica la estructura arquetípica del Viaje del Héroe para diseñar secuencias didácticas motivadoras donde el estudiante se convierta en el protagonista de su propio aprendizaje.",
        skills: ["Pensamiento de diseño narrativo (storytelling)", "Análisis de personajes", "Estructuración de metas y desafíos pedagógicos", "Fomento de la resiliencia en los alumnos"],
        date: "Viernes, 3 de Julio",
        time: "2:00 PM a 5:00 PM",
        location: "Lugar céntrico por confirmar",
        type: "Presencial"
      },
      {
        id: 3,
        title: "Lectura Creativa",
        icon: "📖",
        competency: "Transforma el acto pasivo de la lectura en una experiencia sensorial y escénica interactiva (lectura dramatizada, paisajes sonoros, etc.).",
        skills: ["Comprensión lectora profunda", "Interpretación vocal", "Animación lectora", "Capacidad para despertar el hábito de la lectura mediante el juego"],
        date: "Viernes, 17 de Julio",
        time: "2:00 PM a 5:00 PM",
        location: "Lugar céntrico por confirmar",
        type: "Presencial"
      },
      {
        id: 4,
        title: "Arte Terapia y sus Herramientas",
        icon: "🎨",
        competency: "Utiliza la expresión plástica y visual como un canal de contención emocional, autoconocimiento y diagnóstico del clima escolar.",
        skills: ["Empatía", "Escucha activa a través del arte", "Sensibilidad estética", "Manejo de dinámicas de relajación y resolución de conflictos mediante el color y la forma"],
        date: "Viernes, 31 de Julio",
        time: "2:00 PM a 5:00 PM",
        location: "Lugar céntrico por confirmar",
        type: "Presencial"
      },
      {
        id: 5,
        title: "Construcción de Personajes (Taller Práctico con Reciclaje)",
        icon: "🛠️",
        competency: "Desarrolla proyectos tridimensionales utilizando materiales de descarte, vinculando la conciencia ambiental con la conceptualización de personajes.",
        skills: ["Psicomotricidad fina", "Pensamiento ecológico y sostenible", "Resolución de problemas con recursos limitados", "Pedagogía basada en el diseño manual (maker)"],
        date: "Viernes, 14 de Agosto",
        time: "2:00 PM a 5:00 PM",
        location: "Lugar céntrico por confirmar",
        type: "Presencial"
      },
      {
        id: 6,
        title: "Escritura Creativa en el Universo de Juracán",
        icon: "🌪️",
        competency: "Integra la mitología e identidad cultural local como detonantes para la creación de textos literarios y el análisis crítico de textos históricos.",
        skills: ["Redacción literaria", "Contextualización cultural", "Investigación histórica-mitológica", "Reinterpretación de narrativas ancestrales aplicadas al currículo"],
        date: "Viernes, 28 de Agosto",
        time: "2:00 PM a 5:00 PM",
        location: "Lugar céntrico por confirmar",
        type: "Presencial"
      },
      {
        id: 7,
        title: "El Escenario para Enseñar (Herramientas de Teatro)",
        icon: "🎪",
        competency: "Domina el espacio áulico utilizando la voz, el cuerpo y la presencia escénica como recursos didácticos de alto impacto para captar la atención.",
        skills: ["Expresión corporal", "Modulación de la voz", "Manejo de la improvisación frente a imprevistos", "Proyección escénica para mantener el interés del grupo"],
        date: "Viernes, 11 de Septiembre",
        time: "2:00 PM a 5:00 PM",
        location: "Lugar céntrico por confirmar",
        type: "Presencial"
      },
      {
        id: 8,
        title: "Emprendiendo en el Aula",
        icon: "🚀",
        competency: "Implementa metodologías activas que ayuden a los estudiantes a identificar sus talentos individuales, pasiones y potencial emprendedor.",
        skills: ["Pensamiento crítico", "Visión de liderazgo", "Orientación al logro", "Resiliencia ante el fracaso", "Metodologías para el descubrimiento vocacional"],
        date: "Viernes, 25 de Septiembre",
        time: "2:00 PM a 5:00 PM",
        location: "Lugar céntrico por confirmar",
        type: "Presencial"
      },
      {
        id: 9,
        title: "Danza Ancestral",
        icon: "💃",
        competency: "Utiliza el movimiento corporal rítmico y la reconexión con las raíces culturales para liberar tensiones y desbloquear barreras emocionales colectivas.",
        skills: ["Expresión rítmica", "Superación del pánico escénico", "Desinhibición formativa", "Cohesión grupal", "Autoconfianza física"],
        date: "Por acordar con el grupo (antes de finalizar sep.)",
        time: "Por definir (con el grupo)",
        location: "Lugar céntrico por confirmar",
        type: "Presencial"
      },
      {
        id: 10,
        title: "Gamificación: Construyendo Narrativas Interactivas",
        icon: "🎮",
        competency: "Diseña entornos de aprendizaje basados en la mecánica de los juegos (puntos, niveles, misiones) para potenciar la motivación intrínseca del estudiante.",
        skills: ["Pensamiento lógico-lúdico", "Diseño de experiencias de usuario (UX) pedagógicas", "Estructuración de sistemas de recompensa", "Evaluación formativa interactiva"],
        date: "Por acordar con el grupo (antes de finalizar sep.)",
        time: "Por definir (con el grupo)",
        location: "Lugar céntrico por confirmar",
        type: "Presencial"
      }
    ]
  },
  colors: {
    primary: "#a855f7",
    tertiary: "#ec4899",
    'bg-main': "#fbf9ff",
    'text-title': "#1a082e"
  },
  sutzModules: DEFAULT_SUTZ_MODULES,
  creatika: {
    storyMachineIntro: "Combina personaje, escenario y conflicto para generar ideas de historias al instante.",
    colorTheoryIntro: "Explora la ciencia del color, modos HSL, contrastes y armonías interactivas."
  },
  tek100: {
    numberSequencesIntro: "Descubre patrones lógicos, sucesiones algebraicas y retos de agilidad mental.",
    solarSystemIntro: "Navega en 3D por la órbita de los planetas y sus magnitudes astronómicas."
  },
  tiendaConfig: {
    announcement: "¡Nuevas publicaciones y guías pedagógicas disponibles para el ciclo escolar!",
    whatsappPhone: CONTACT.whatsappPhone
  },
  mercadoConfig: {
    announcement: "Envíos a todo el país en 24-48 hrs · Descuentos por volumen para colegios y docentes",
    whatsappPhone: CONTACT.whatsappPhone,
    bannerTitle: "Mercado Educativo & Creativo",
    bannerSubtitle: "Materiales didácticos, cuentos y proyectos pedagógicos directos de la editorial",
    showPromoStrip: true
  },
  mercadoProducts: [],
  mercadoCollections: [],
  mercadoCategories: [],
  landingConfig: {
    cards: {
      sutz: {
        title: 'Sutz Descubre',
        badge: 'Mundo Virtual',
        kicheTag: "Nube en K'iche'",
        desc: 'Un mundo virtual que evoluciona con el estudiante y su aprendizaje.'
      },
      creatika: {
        title: 'Creatika',
        badge: 'Expresión & Arte',
        kicheTag: 'Creatividad',
        desc: 'Suite de herramientas para el desarrollo de la creatividad y las habilidades artísticas y estéticas.'
      },
      tek100: {
        title: '100tek',
        badge: 'Metodología STEAM',
        kicheTag: 'Ciencia & STEM',
        desc: 'Espacio para la metodología STEAM o STEM.'
      },
      lab: {
        title: 'LAB',
        badge: 'Integración Educativa',
        kicheTag: 'Talleres & Materiales',
        desc: 'Talleres y materiales originales para una perfecta integración educativa.'
      }
    },
    sections: {
      sutz: {
        title: 'Sutz Descubre',
        badge: 'MUNDO VIRTUAL',
        body: "Un mundo virtual que evoluciona con el estudiante y su aprendizaje. En idioma K'iche', Sutz significa Nube. Es un mapa hexagonal interactivo diseñado para adaptar el conocimiento, las leyendas culturales y las lecciones didácticas al ritmo de cada alumno.",
        bullets: [
          'Aprendizaje Evolutivo: Adaptación constante según el avance del estudiante.',
          'Navegación Hexagonal: Descubrimiento de biomas, montañas, bosques y desafíos.',
          'Raíces Culturales: Integración de la mitología del Popol Vuh y saberes ancestrales.'
        ],
        bgImage: ''
      },
      creatika: {
        title: 'Creatika',
        badge: 'EXPRESIÓN & ARTE',
        body: 'Suite de herramientas para el desarrollo de la creatividad y las habilidades artísticas y estéticas. Estimula el pensamiento divergente, la composición cromática y la creación literaria interactiva.',
        bullets: [
          'Código del Estudiante: Manifiesto de autonomía, criterio ético y pensamiento crítico.',
          'Código Docente: Marco interactivo de competencias para el maestro contemporáneo.',
          'Teoría del Color: Explorador interactivo de armonías visuales y sensibilidad estética.',
          'Máquina de Cuentos: Generador creativo para la escritura de narrativas originales.'
        ],
        bgImage: ''
      },
      tek100: {
        title: '100tek',
        badge: 'METODOLOGÍA STEAM / STEM',
        body: 'Espacio para la metodología STEAM o STEM (Science, Technology, Engineering, Arts, Mathematics). Integra simulaciones astronómicas, secuencias lógicas y pensamiento computacional.',
        bullets: [
          'Sistema Solar 3D: Simulación del espacio para la comprensión de fenómenos astronómicos.',
          'Secuencias Numéricas: Desafíos para fortalecer el razonamiento matemático abstracto.',
          'Pensamiento Científico: Enfoque interdisciplinario centrado en la investigación.'
        ],
        bgImage: ''
      },
      lab: {
        title: 'LAB',
        badge: 'INTEGRACIÓN EDUCATIVA',
        body: 'Talleres y materiales originales para una perfecta integración educativa. Recursos diseñados para facilitar la labor docente y enriquecer las dinámicas en el aula.',
        bullets: [
          'Materiales Didácticos: Recursos pedagógicos alineados a las competencias clave.',
          'Animación Educativa: Laboratorios audiovisuales que potencian la comprensión.',
          'Talleres Integrales: Guías metodológicas para docentes y estudiantes.'
        ],
        bgImage: ''
      }
    }
  },
  techTreeNodes: generateDefaultTechTree(),
  pozoIdeas: {
    intro: "La Gran Galería es el banco central de proyectos, retos y propuestas pedagógicas para el Ecosistema Sutz.",
    ideas: [
      {
        id: "idea-1",
        title: "Laboratorio de Códices y Tipografía K'iche'",
        description: "Taller de diseño de glifos mayas vectoriales interactivos para la creación de cuentos ilustrados.",
        category: "creatika",
        status: "desarrollo",
        tags: ["Arte", "Tipografía", "Glifos", "Cuentos"],
        targetAudience: "Estudiantes de Primaria Alta y Básico",
        targetAge: "10-15 años",
        notes: "Integrar con el generador de la Máquina de Cuentos."
      },
      {
        id: "idea-2",
        title: "Simulador de Órbitas Keplerianas Avanzado",
        description: "Expansión del Sistema Solar 3D con cálculo gravitacional en tiempo real.",
        category: "100tek",
        status: "semilla",
        tags: ["Ciencia", "Astronomía", "Física", "3D"],
        targetAudience: "Estudiantes de Ciclo Básico y Diversificado",
        targetAge: "12-18 años",
        notes: "Uso de Three.js y shaders personalizados."
      },
      {
        id: "idea-3",
        title: "Pabellón de Realidad Aumentada Popol Vuh",
        description: "Visualización de seres mitológicos mayas en 3D sobre marcadores impresos.",
        category: "sutz",
        status: "semilla",
        tags: ["RA", "Cultura", "Mito", "Interactividad"],
        targetAudience: "Toda la comunidad educativa",
        targetAge: "Todas las edades",
        notes: "Revisar compatibilidad con WebXR en móviles."
      },
      {
        id: "idea-4",
        title: "Expansión de Biomas Subterráneos de Xibalbá",
        description: "Expansión del mapa hexagonal con bioma de obsidiana y desafíos del inframundo Xibalbá.",
        category: "sutz",
        status: "semilla",
        tags: ["Mapa", "Hexágonos", "Popol Vuh", "Xibalbá"],
        targetAudience: "Todos los exploradores de Sutz",
        targetAge: "Todas las edades",
        notes: "Conectar con el árbol de habilidades tecnológicas."
      }
    ]
  },
  map: [

    {
      id: "0,0",
      row: 0,
      col: 0,
      title: "Portal Lluvia de Ideas",
      code: "STZ-MAPA-C01",
      glowColor: "rgba(255, 255, 255, 0.85)",
      pillar: "sutz",
      layerBg: { type: "none", value: "" },
      layerDeco: { type: "none", value: "" },
      layerInteractive: { type: "icon", value: "🌌" },
      action: { type: "none", target: "" }
    },
    {
      id: "0,-2",
      row: 0,
      col: -2,
      title: "Gran Galería",
      code: "CRK-GALERIA-C01",
      glowColor: "rgba(236, 72, 153, 0.85)",
      pillar: "creatika",
      layerBg: { type: "none", value: "" },
      layerDeco: { type: "none", value: "" },
      layerInteractive: { type: "icon", value: "🏛️" },
      action: { type: "navigate", target: "/gran-galeria" }
    },
    {
      id: "-1,-1",
      row: -1,
      col: -1,
      title: "Máquina de Cuentos",
      code: "CRK-STORY-C01",
      glowColor: "rgba(236, 72, 153, 0.85)",
      pillar: "creatika",
      layerBg: { type: "none", value: "" },
      layerDeco: { type: "none", value: "" },
      layerInteractive: { type: "icon", value: "🎰" },
      action: { type: "navigate", target: "/creatika/maquina-de-cuentos" }
    },
    {
      id: "1,-1",
      row: 1,
      col: -1,
      title: "Teoría del Color",
      code: "CRK-COLOR-C01",
      glowColor: "rgba(245, 158, 11, 0.85)",
      pillar: "creatika",
      layerBg: { type: "none", value: "" },
      layerDeco: { type: "none", value: "" },
      layerInteractive: { type: "icon", value: "🎨" },
      action: { type: "navigate", target: "/creatika/teoria-del-color" }
    },
    {
      id: "1,1",
      row: 1,
      col: 1,
      title: "Secuencias Numéricas",
      code: "TEK-SECUENCIAS-C01",
      glowColor: "rgba(56, 189, 248, 0.85)",
      pillar: "100tek",
      layerBg: { type: "none", value: "" },
      layerDeco: { type: "none", value: "" },
      layerInteractive: { type: "icon", value: "🔢" },
      action: { type: "navigate", target: "/100tek/secuencias-numericas" }
    },
    {
      id: "0,2",
      row: 0,
      col: 2,
      title: "Sistema Solar Interactivo",
      code: "TEK-SOLAR-C01",
      glowColor: "rgba(168, 85, 247, 0.85)",
      pillar: "100tek",
      layerBg: { type: "none", value: "" },
      layerDeco: { type: "none", value: "" },
      layerInteractive: { type: "icon", value: "🪐" },
      action: { type: "navigate", target: "/100tek/sistema-solar" }
    },
    {
      id: "1,0",
      row: 1,
      col: 0,
      title: "Tienda de Cuentos",
      code: "TND-LIBROS-C01",
      glowColor: "rgba(59, 130, 246, 0.85)",
      pillar: "tienda",
      layerBg: { type: "none", value: "" },
      layerDeco: { type: "none", value: "" },
      layerInteractive: { type: "icon", value: "📚" },
      action: { type: "navigate", target: "/libros" }
    },
    {
      id: "0,-1",
      row: 0,
      col: -1,
      title: "Laboratorios Pedagógicos",
      code: "LAB-HOME-C01",
      glowColor: "rgba(34, 197, 94, 0.85)",
      pillar: "lab",
      layerBg: { type: "none", value: "" },
      layerDeco: { type: "none", value: "" },
      layerInteractive: { type: "icon", value: "🧪" },
      action: { type: "navigate", target: "/laboratorios" }
    },
    {
      id: "0,1",
      row: 0,
      col: 1,
      title: "Minecraft",
      code: "TEK-MINECRAFT-C01",
      glowColor: "rgba(16, 185, 129, 0.85)",
      pillar: "100tek",
      layerBg: { type: "none", value: "" },
      layerDeco: { type: "none", value: "" },
      layerInteractive: { type: "icon", value: "⚔️" },
      action: { type: "external", target: "https://mc.lluviadeideaseditorial.com/" }
    },
    {
      id: "-1,1",
      row: -1,
      col: 1,
      title: "Universo de Juracán",
      glowColor: "rgba(168, 85, 247, 0.85)",
      pillar: "sutz",
      layerBg: { type: "none", value: "" },
      layerDeco: { type: "none", value: "" },
      layerInteractive: { type: "icon", value: "🌪️" },
      action: { type: "navigate", target: "/universo-de-juracan" }
    },
    {
      id: "2,-1",
      row: 2,
      col: -1,
      title: "Camazotz",
      glowColor: "rgba(255, 200, 100, 0.6)",
      pillar: "sutz",
      layerBg: { type: "none", value: "" },
      layerDeco: { type: "none", value: "" },
      layerInteractive: { type: "image", value: "/assets/Camazotz%20titulo-C5JiC7dN.png" },
      action: { type: "modal", target: "story-camazotz" }
    },
    {
      id: "2,0",
      row: 2,
      col: 0,
      title: "Ixkik",
      glowColor: "rgba(255, 200, 100, 0.6)",
      pillar: "sutz",
      layerBg: { type: "none", value: "" },
      layerDeco: { type: "none", value: "" },
      layerInteractive: { type: "image", value: "/assets/Ixkik%20titulo-DSlfuPJ0.png" },
      action: { type: "modal", target: "story-ixkik" }
    },
    {
      id: "-2,0",
      row: -2,
      col: 0,
      title: "Ixmukané",
      glowColor: "rgba(255, 200, 100, 0.6)",
      pillar: "sutz",
      layerBg: { type: "none", value: "" },
      layerDeco: { type: "none", value: "" },
      layerInteractive: { type: "image", value: "/assets/Ixmukanne%20titulo-DLpUcWwx.png" },
      action: { type: "modal", target: "story-ixmukanne" }
    },
    {
      id: "-2,1",
      row: -2,
      col: 1,
      title: "Juracán (Mito)",
      glowColor: "rgba(255, 200, 100, 0.6)",
      pillar: "sutz",
      layerBg: { type: "none", value: "" },
      layerDeco: { type: "none", value: "" },
      layerInteractive: { type: "image", value: "/assets/Juracan%20titulo-CJ--KpLx.png" },
      action: { type: "modal", target: "story-juracan" }
    },
    {
      id: "-1,2",
      row: -1,
      col: 2,
      title: "Ququmatz",
      glowColor: "rgba(255, 200, 100, 0.6)",
      pillar: "sutz",
      layerBg: { type: "none", value: "" },
      layerDeco: { type: "none", value: "" },
      layerInteractive: { type: "image", value: "/assets/Ququmatz%20titulo-DSHBqZmr.png" },
      action: { type: "modal", target: "story-ququmatz" }
    }
  ],
  granGaleria: DEFAULT_GRAN_GALERIA
};

const PortalConfigContext = createContext<PortalConfigContextProps | undefined>(undefined);

const getInitialConfig = (): PortalConfig => {
  let base = DEFAULT_CONFIG;
  try {
    const cached = localStorage.getItem('portal_config_cache');
    if (cached) {
      const parsed = JSON.parse(cached);
      if (parsed && typeof parsed === 'object') {
        base = { ...DEFAULT_CONFIG, ...parsed };
      }
    }
    // Recuperar drafts de mercado si existen en localStorage para evitar pérdida de datos
    const colDraft = localStorage.getItem('mercado_collections_draft');
    if (colDraft) {
      try {
        const parsedCols = JSON.parse(colDraft);
        if (Array.isArray(parsedCols) && parsedCols.length > 0) {
          base = { ...base, mercadoCollections: parsedCols };
        }
      } catch {}
    }
    const prodDraft = localStorage.getItem('mercado_products_draft');
    if (prodDraft) {
      try {
        const parsedProds = JSON.parse(prodDraft);
        if (Array.isArray(parsedProds) && parsedProds.length > 0) {
          base = { ...base, mercadoProducts: parsedProds };
        }
      } catch {}
    }
    const catDraft = localStorage.getItem('mercado_categories_draft');
    if (catDraft) {
      try {
        const parsedCats = JSON.parse(catDraft);
        if (Array.isArray(parsedCats) && parsedCats.length > 0) {
          base = { ...base, mercadoCategories: parsedCats };
        }
      } catch {}
    }
  } catch (err) {
    console.warn("Could not read cached config from localStorage:", err);
  }
  return base;
};

export const PortalConfigProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [config, setConfig] = useState<PortalConfig>(getInitialConfig);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const configDocRef = doc(db, 'config', 'portal');
    const unsubscribe = onSnapshot(configDocRef, (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data() as PortalConfig;

        const defaultLanding = DEFAULT_CONFIG.landingConfig!;
        const defaultSections = defaultLanding.sections!;
        const mergedLanding = {
          ...defaultLanding,
          ...(data.landingConfig || {}),
          cards: {
            ...defaultLanding.cards,
            ...(data.landingConfig?.cards || {})
          },
          sections: {
            ...defaultSections,
            ...(data.landingConfig?.sections || {}),
            sutz: {
              ...defaultSections.sutz,
              ...(data.landingConfig?.sections?.sutz || {})
            },
            creatika: {
              ...defaultSections.creatika,
              ...(data.landingConfig?.sections?.creatika || {})
            },
            tek100: {
              ...defaultSections.tek100,
              ...(data.landingConfig?.sections?.tek100 || {})
            },
            lab: {
              ...defaultSections.lab,
              ...(data.landingConfig?.sections?.lab || {})
            }
          },
          promoVideos: {
            ...defaultLanding.promoVideos,
            ...(data.landingConfig?.promoVideos || {})
          }
        };

        const rawPortalMap = Array.isArray(data.map) && data.map.length > 0 ? data.map : (DEFAULT_CONFIG.map || []);
        const { cleaned: sanitizedPortalMap } = sanitizeLegacyBingoHexes(rawPortalMap);

        const mergedConfig: PortalConfig = {
          ...DEFAULT_CONFIG,
          ...data,
          hero: { ...DEFAULT_CONFIG.hero, ...(data.hero || {}) },
          landingConfig: mergedLanding,
          map: sanitizedPortalMap,
          sutzModules: mergeSutzModules(data.sutzModules),
          techTreeNodes: data.techTreeNodes || DEFAULT_CONFIG.techTreeNodes,
          creatika: { ...DEFAULT_CONFIG.creatika, ...(data.creatika || {}) },
          tek100: { ...DEFAULT_CONFIG.tek100, ...(data.tek100 || {}) },
          tiendaConfig: data.tiendaConfig || (data as unknown as { catalogoConfig?: TiendaConfig }).catalogoConfig || DEFAULT_CONFIG.tiendaConfig,
          mercadoConfig: { ...(DEFAULT_CONFIG.mercadoConfig || {}), ...(data.mercadoConfig || {}) },
          mercadoProducts: Array.isArray(data.mercadoProducts) ? data.mercadoProducts : DEFAULT_CONFIG.mercadoProducts,
          mercadoCollections: Array.isArray(data.mercadoCollections) ? data.mercadoCollections : (DEFAULT_CONFIG.mercadoCollections || []),
          mercadoCategories: Array.isArray(data.mercadoCategories) ? data.mercadoCategories : (DEFAULT_CONFIG.mercadoCategories || []),
          granGaleria: data.granGaleria || DEFAULT_CONFIG.granGaleria,
          archetypeImages: { ...(DEFAULT_CONFIG.archetypeImages || {}), ...(data.archetypeImages || {}) },
          journeyStageImages: { ...(DEFAULT_CONFIG.journeyStageImages || {}), ...(data.journeyStageImages || {}) }
        };
        
        // Cache to localStorage for instant 0ms loads on page refresh
        try {
          localStorage.setItem('portal_config_cache', JSON.stringify(mergedConfig));
        } catch {
          // ignore quota limits
        }

        setConfig(prev => ({
          ...mergedConfig,
          mercadoCollections: (Array.isArray(data.mercadoCollections) && data.mercadoCollections.length > 0)
            ? data.mercadoCollections
            : (prev.mercadoCollections && prev.mercadoCollections.length > 0 ? prev.mercadoCollections : (DEFAULT_CONFIG.mercadoCollections || [])),
          mercadoProducts: (Array.isArray(data.mercadoProducts) && data.mercadoProducts.length > 0)
            ? data.mercadoProducts
            : (prev.mercadoProducts && prev.mercadoProducts.length > 0 ? prev.mercadoProducts : (DEFAULT_CONFIG.mercadoProducts || [])),
          mercadoCategories: (Array.isArray(data.mercadoCategories) && data.mercadoCategories.length > 0)
            ? data.mercadoCategories
            : (prev.mercadoCategories && prev.mercadoCategories.length > 0 ? prev.mercadoCategories : (DEFAULT_CONFIG.mercadoCategories || [])),
          granGaleria: data.granGaleria || prev.granGaleria || DEFAULT_CONFIG.granGaleria,
          sutzModules: (prev.sutzModules && prev.sutzModules.length > 0)
            ? prev.sutzModules
            : mergedConfig.sutzModules
        }));
      } else {
        setDoc(configDocRef, DEFAULT_CONFIG).catch(err => {
          console.error("Error initializing config in firestore:", err);
        });
      }
      setLoading(false);
    }, (err) => {
      console.error("Firestore listener error:", err);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // Sincronización en tiempo real con la colección independiente 'archetype_assets'
  // Garantiza que las imágenes de arquetipos y etapas nunca saturen el documento de 1MB de config/portal
  useEffect(() => {
    const unsubAssets = subscribeArchetypeAssets(({ archetypes, journey }) => {
      setConfig((prev) => ({
        ...prev,
        archetypeImages: {
          ...(prev.archetypeImages || {}),
          ...archetypes
        },
        journeyStageImages: {
          ...(prev.journeyStageImages || {}),
          ...journey
        }
      }));
    });
    return () => unsubAssets();
  }, []);

  // Sincronización en tiempo real con el documento independiente 'config/sutz_map'
  // Desacopla el mapa de hexágonos para que nunca sature los 1MB de config/portal
  useEffect(() => {
    const sutzMapDocRef = doc(db, 'config', 'sutz_map');
    const unsubMap = onSnapshot(sutzMapDocRef, (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        if (Array.isArray(data.map) && data.map.length > 0) {
          const { cleaned: withoutBingo, removed: hadLegacyBingo } = sanitizeLegacyBingoHexes(data.map);
          let hasUpdated = hadLegacyBingo;
          const normalizedMap = withoutBingo.map((hex: CustomHexagon) => {
            const isGaleria = (hex.title || '').toLowerCase().includes('galer') || (hex.action?.target || '').toLowerCase().includes('galeria');
            if (isGaleria && hex.pillar !== 'creatika') {
              hasUpdated = true;
              return { ...hex, pillar: 'creatika' as const };
            }
            return hex;
          });
          setConfig(prev => ({
            ...prev,
            map: normalizedMap
          }));
          if (hasUpdated) {
            setDoc(sutzMapDocRef, { map: normalizedMap }, { merge: true }).catch(err => {
              console.warn('[PortalConfigContext] Auto-update mapa Sutz:', err);
            });
          }
        }
      }
    }, (err) => {
      console.warn('[PortalConfigContext] Listener config/sutz_map:', err);
    });
    return () => unsubMap();
  }, []);

  // Sincronización en tiempo real con el documento independiente 'config/sutz_modules'
  // Centraliza el catálogo ordenado y reglas de acceso de Creatika, 100tek y LAB
  useEffect(() => {
    const modulesDocRef = doc(db, 'config', 'sutz_modules');
    const unsubModules = onSnapshot(modulesDocRef, (snap) => {
      if (snap.exists()) {
        const data = snap.data() as { modules?: SutzModuleItem[] };
        if (Array.isArray(data.modules)) {
          const merged = mergeSutzModules(data.modules);
          setConfig(prev => ({
            ...prev,
            sutzModules: merged
          }));
        }
      }
    }, (err) => {
      console.warn('[PortalConfigContext] Listener config/sutz_modules:', err);
    });
    return () => unsubModules();
  }, []);

  // Sincronización en tiempo real con el documento independiente 'config/mercado_collections'
  // Desacopla las colecciones para que nunca saturen los 1MB de config/portal
  useEffect(() => {
    const colDocRef = doc(db, 'config', 'mercado_collections');
    const unsubCol = onSnapshot(colDocRef, (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        if (Array.isArray(data.collections)) {
          setConfig(prev => ({
            ...prev,
            mercadoCollections: data.collections
          }));
          try {
            localStorage.setItem('mercado_collections_draft', JSON.stringify(data.collections));
          } catch {}
        }
      }
    }, (err) => {
      console.warn('[PortalConfigContext] Listener config/mercado_collections:', err);
    });
    return () => unsubCol();
  }, []);

  // Sincronización en tiempo real con el documento independiente 'config/mercado_products'
  // Desacopla los productos para que nunca saturen los 1MB de config/portal
  useEffect(() => {
    const prodDocRef = doc(db, 'config', 'mercado_products');
    const unsubProd = onSnapshot(prodDocRef, (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        if (Array.isArray(data.products)) {
          setConfig(prev => ({
            ...prev,
            mercadoProducts: data.products
          }));
          try {
            localStorage.setItem('mercado_products_draft', JSON.stringify(data.products));
          } catch {}
        }
      }
    }, (err) => {
      console.warn('[PortalConfigContext] Listener config/mercado_products:', err);
    });
    return () => unsubProd();
  }, []);

  // Sincronización en tiempo real con el documento independiente 'config/gran_galeria'
  // Desacopla Gran Galería / Gran Biblioteca para que nunca sature los 1 MiB de config/portal
  useEffect(() => {
    const galeriaDocRef = doc(db, 'config', 'gran_galeria');
    const unsubGaleria = onSnapshot(galeriaDocRef, (snap) => {
      if (snap.exists()) {
        const data = snap.data() as { granGaleria?: GranGaleriaConfig };
        if (data.granGaleria) {
          setConfig(prev => ({
            ...prev,
            granGaleria: normalizeGranGaleriaContests(data.granGaleria!)
          }));
        }
      }
    }, (err) => {
      console.warn('[PortalConfigContext] Listener config/gran_galeria:', err);
    });
    return () => unsubGaleria();
  }, []);

  // Sincronización en tiempo real con el documento independiente 'config/mercado_categories'
  useEffect(() => {
    const catDocRef = doc(db, 'config', 'mercado_categories');
    const unsubCat = onSnapshot(catDocRef, (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        if (Array.isArray(data.categories)) {
          setConfig(prev => ({
            ...prev,
            mercadoCategories: data.categories
          }));
          try {
            localStorage.setItem('mercado_categories_draft', JSON.stringify(data.categories));
          } catch {}
        }
      }
    }, (err) => {
      console.warn('[PortalConfigContext] Listener config/mercado_categories:', err);
    });
    return () => unsubCat();
  }, []);

  useEffect(() => {
    if (config && config.colors) {
      Object.entries(config.colors).forEach(([key, val]) => {
        document.documentElement.style.setProperty(`--${key}`, val);
      });
    }
  }, [config]);

  const saveSutzModulesToFirestore = async (modules: SutzModuleItem[]) => {
    const normalized = mergeSutzModules(modules);
    const modulesDocRef = doc(db, 'config', 'sutz_modules');
    await setDoc(modulesDocRef, { modules: normalized, updatedAt: new Date().toISOString() }, { merge: true });
    setConfig((prev) => {
      const updated = { ...prev, sutzModules: normalized };
      try {
        localStorage.setItem('portal_config_cache', JSON.stringify(updated));
      } catch {
        // ignore quota
      }
      return updated;
    });
  };

  const saveSutzMapToFirestore = async (newMap: CustomHexagon[]) => {
    const sutzMapDocRef = doc(db, 'config', 'sutz_map');
    await setDoc(sutzMapDocRef, { map: newMap, updatedAt: new Date().toISOString() }, { merge: true });
    setConfig((prev) => {
      const updated = { ...prev, map: newMap };
      try {
        localStorage.setItem('portal_config_cache', JSON.stringify(updated));
      } catch {
        // ignore quota
      }
      return updated;
    });
  };

  const saveMercadoCollectionsToFirestore = async (collections: BookCollectionConfig[]) => {
    // Comprimir cualquier imagen Base64 para que la colección sea ligera (< 150KB)
    const sanitizedCollections = await Promise.all(
      collections.map(async (col) => {
        const c = { ...col };
        if (c.image && c.image.startsWith('data:')) {
          c.image = await shrinkBase64Image(c.image, 480, 640, 0.68);
        }
        if (Array.isArray(c.includedBooks)) {
          c.includedBooks = await Promise.all(
            c.includedBooks.map(async (b) => {
              const bookCopy = { ...b };
              if (bookCopy.image && bookCopy.image.startsWith('data:')) {
                bookCopy.image = await shrinkBase64Image(bookCopy.image, 380, 520, 0.65);
              }
              return bookCopy;
            })
          );
        }
        return c;
      })
    );

    const docRef = doc(db, 'config', 'mercado_collections');
    await setDoc(docRef, { collections: sanitizedCollections, updatedAt: new Date().toISOString() }, { merge: true });

    try {
      localStorage.setItem('mercado_collections_draft', JSON.stringify(sanitizedCollections));
    } catch {}

    setConfig(prev => ({
      ...prev,
      mercadoCollections: sanitizedCollections
    }));
  };

  const saveMercadoProductsToFirestore = async (products: MercadoProductConfig[]) => {
    const sanitizedProducts = await Promise.all(
      products.map(async (prod) => {
        const p = { ...prod };
        if (p.image && p.image.startsWith('data:')) {
          p.image = await shrinkBase64Image(p.image, 480, 640, 0.68);
        }
        return p;
      })
    );

    const docRef = doc(db, 'config', 'mercado_products');
    await setDoc(docRef, { products: sanitizedProducts, updatedAt: new Date().toISOString() }, { merge: true });

    try {
      localStorage.setItem('mercado_products_draft', JSON.stringify(sanitizedProducts));
    } catch {}

    setConfig(prev => ({
      ...prev,
      mercadoProducts: sanitizedProducts
    }));
  };

  const saveMercadoCategoriesToFirestore = async (categories: MercadoCategoryConfig[]) => {
    const docRef = doc(db, 'config', 'mercado_categories');
    await setDoc(docRef, { categories, updatedAt: new Date().toISOString() }, { merge: true });

    try {
      localStorage.setItem('mercado_categories_draft', JSON.stringify(categories));
    } catch {}

    setConfig(prev => ({
      ...prev,
      mercadoCategories: categories
    }));
  };

  const saveGranGaleriaToFirestore = async (granGaleria: GranGaleriaConfig) => {
    const shrinkIfBase64 = (url?: string) =>
      url && url.startsWith('data:image') ? shrinkBase64Image(url, 420, 560, 0.65) : Promise.resolve(url);

    const sanitizedTexts = await Promise.all(
      (granGaleria.texts || []).map(async (t) => ({
        ...t,
        ...(t.coverImage ? { coverImage: await shrinkIfBase64(t.coverImage) } : {})
      }))
    );

    const sanitizedArtworks = await Promise.all(
      (granGaleria.artworks || []).map(async (a) => ({
        ...a,
        imageUrl: (await shrinkIfBase64(a.imageUrl)) || a.imageUrl
      }))
    );

    const sanitizedVideos = await Promise.all(
      (granGaleria.videos || []).map(async (v) => ({
        ...v,
        ...(v.thumbnailUrl ? { thumbnailUrl: await shrinkIfBase64(v.thumbnailUrl) } : {})
      }))
    );

    const sanitizedContests = await Promise.all(
      (granGaleria.contests || []).map(async (c) => ({
        ...c,
        ...(c.bannerImage ? { bannerImage: await shrinkIfBase64(c.bannerImage) } : {})
      }))
    );

    const sanitizedGaleria: GranGaleriaConfig = {
      ...granGaleria,
      texts: sanitizedTexts,
      artworks: sanitizedArtworks,
      videos: sanitizedVideos,
      contests: sanitizedContests
    };

    const galeriaDocRef = doc(db, 'config', 'gran_galeria');
    await setDoc(galeriaDocRef, { granGaleria: sanitizedGaleria, updatedAt: new Date().toISOString() }, { merge: true });

    setConfig(prev => {
      const updated = { ...prev, granGaleria: sanitizedGaleria };
      try {
        localStorage.setItem('portal_config_cache', JSON.stringify(updated));
      } catch {
        // ignore quota
      }
      return updated;
    });
  };

  const saveConfigToFirestore = async (newConfig: PortalConfig) => {
    // IMPORTANTE: Excluir archetypeImages, journeyStageImages, map, granGaleria, mercadoProducts,
    // mercadoCollections y mercadoCategories de config/portal para que NUNCA excedan 1 MiB (1,048,576 bytes)
    const {
      archetypeImages,
      journeyStageImages,
      map,
      sutzModules,
      granGaleria,
      mercadoProducts,
      mercadoCollections,
      mercadoCategories,
      ...portalDocData
    } = newConfig;

    const configDocRef = doc(db, 'config', 'portal');
    await setDoc(configDocRef, { ...portalDocData, granGaleria: deleteField() }, { merge: true });

    if (granGaleria !== undefined) {
      await saveGranGaleriaToFirestore(granGaleria);
    }

    if (map && Array.isArray(map) && map.length > 0) {
      await saveSutzMapToFirestore(map);
    }

    if (sutzModules !== undefined && Array.isArray(sutzModules)) {
      await saveSutzModulesToFirestore(sutzModules);
    }

    if (mercadoCollections !== undefined && Array.isArray(mercadoCollections)) {
      await saveMercadoCollectionsToFirestore(mercadoCollections);
    }

    if (mercadoProducts !== undefined && Array.isArray(mercadoProducts)) {
      await saveMercadoProductsToFirestore(mercadoProducts);
    }

    if (mercadoCategories !== undefined && Array.isArray(mercadoCategories)) {
      await saveMercadoCategoriesToFirestore(mercadoCategories);
    }

    try {
      localStorage.setItem('portal_config_cache', JSON.stringify(newConfig));
    } catch {}
    setConfig(newConfig);
  };

  const resetConfigToFirestore = async () => {
    const configDocRef = doc(db, 'config', 'portal');
    await setDoc(configDocRef, DEFAULT_CONFIG);
  };

  return (
    <PortalConfigContext.Provider value={{
      config,
      loading,
      saveConfigToFirestore,
      saveSutzMapToFirestore,
      saveSutzModulesToFirestore,
      saveMercadoCollectionsToFirestore,
      saveMercadoProductsToFirestore,
      saveMercadoCategoriesToFirestore,
      saveGranGaleriaToFirestore,
      resetConfigToFirestore
    }}>
      {children}
    </PortalConfigContext.Provider>
  );
};

export const usePortalConfig = () => {
  const context = useContext(PortalConfigContext);
  if (context === undefined) {
    throw new Error('usePortalConfig must be used within a PortalConfigProvider');
  }
  return context;
};
