import React, { Suspense } from 'react';
import { Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import './App.css';
import { useCart } from './context/CartContext';
import { useSutzAccess } from './context/SutzAccessContext';
import { CONTACT } from './constants';
import PageLoader from './components/PageLoader';
import SoundToggle from './components/SoundToggle';
import AcademiaQrTaskBanner from './components/AcademiaQrTaskBanner';
import SutzModuleGuard from './components/sutz/SutzModuleGuard';

import { soundEffects } from './utils/soundEffects';

// Lazy load routes to code-split heavy bundles (Gerencia/PDF, cotizaciones, juegos, etc.)
const Home = React.lazy(() => import('./pages/Home'));
const CreatikaHub = React.lazy(() => import('./pages/CreatikaHub'));
const Gerencia = React.lazy(() => import('./Gerencia'));
const CotizacionView = React.lazy(() => import('./CotizacionView'));
const Sutz = React.lazy(() => import('./pages/Sutz'));
const Juracan = React.lazy(() => import('./pages/Juracan'));
const Laboratorios = React.lazy(() => import('./pages/Laboratorios'));
const StoryMachine = React.lazy(() => import('./components/games/StoryMachine'));
const ColorTheory = React.lazy(() => import('./pages/ColorTheory'));
const SolarSystem = React.lazy(() => import('./pages/SolarSystem'));
const NumberSequences = React.lazy(() => import('./pages/NumberSequences'));
const CodigoDocente = React.lazy(() => import('./pages/CodigoDocente'));
const CodigoEstudiante = React.lazy(() => import('./pages/CodigoEstudiante'));
const NotFound = React.lazy(() => import('./pages/NotFound'));
const NuestrosLibros = React.lazy(() => import('./pages/NuestrosLibros'));
const Neurociencia = React.lazy(() => import('./pages/Neurociencia'));
const ConstruyendoPersonaje = React.lazy(() => import('./pages/ConstruyendoPersonaje'));
const CreacionPersonajes = React.lazy(() => import('./pages/CreacionPersonajes'));
const GranGaleria = React.lazy(() => import('./pages/GranGaleria'));
const MercadoRedirect = React.lazy(() => import('./pages/MercadoRedirect'));
const AtlasAnatomia = React.lazy(() => import('./pages/AtlasAnatomia'));
const TallerExpresion = React.lazy(() => import('./pages/TallerExpresion'));
const EmprendimientoAula = React.lazy(() => import('./pages/EmprendimientoAula'));
const ArteTerapia = React.lazy(() => import('./pages/ArteTerapia'));
const CalendarioMaya = React.lazy(() => import('./pages/CalendarioMaya'));
const TeatroEscolar = React.lazy(() => import('./pages/TeatroEscolar'));
const ContactoQr = React.lazy(() => import('./pages/ContactoQr'));

function App() {
  const navigate = useNavigate();
  const location = useLocation();
  const { cart } = useCart();
  const { autoUnlockBanner, clearAutoUnlockBanner } = useSutzAccess();
  const currentPath = location.pathname;

  const navigateTo = (path: string) => {
    soundEffects.playClick();
    navigate(path);
  };

  // Specific check for Gerencia and Cotizacion View
  if (currentPath === '/gerencia' || currentPath.startsWith('/gerencia/') || currentPath.startsWith('/gerencia?') || currentPath.startsWith('/gerencia#')) {
    return (
      <Suspense fallback={<PageLoader />}>
        <Gerencia />
      </Suspense>
    );
  }

  if (currentPath.startsWith('/cotizacion/')) {
    const id = currentPath.split('/')[2];
    return (
      <Suspense fallback={<PageLoader />}>
        <CotizacionView id={id} />
      </Suspense>
    );
  }

  const isSutzView = currentPath === '/sutz' || currentPath.startsWith('/sutz') || currentPath === '/mundo-virtual';
  const isMercadoView = currentPath.startsWith('/mercado') || currentPath.startsWith('/tienda') || currentPath.startsWith('/catalogo');
  const isAtlasView = currentPath.startsWith('/atlas') || currentPath === '/anatomia' || currentPath.startsWith('/recursos/atlas') || currentPath === '/100tek/atlas';

  return (
    <div className={`app-container ${isSutzView ? 'sutz-view-full' : ''} ${isMercadoView ? 'mercado-view-full' : ''} ${isAtlasView ? 'atlas-view-full' : ''}`}>
      {/* Main Content Area */}
      <main className="main-content">
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/sutz" element={<Sutz />} />
            <Route path="/mundo-virtual" element={<Sutz />} />
            <Route path="/neurociencia" element={<Neurociencia />} />
            <Route path="/libros" element={<NuestrosLibros />} />
            <Route path="/nuestros-libros" element={<NuestrosLibros />} />
            <Route path="/cuento/:storyId" element={<NuestrosLibros />} />
            <Route path="/creatika/maquina-de-cuentos" element={<SutzModuleGuard moduleId="maquina-de-cuentos"><StoryMachine /></SutzModuleGuard>} />
            <Route path="/creatika/taller-de-expresion" element={<SutzModuleGuard moduleId="taller-de-expresion"><TallerExpresion /></SutzModuleGuard>} />
            <Route path="/taller-de-expresion" element={<SutzModuleGuard moduleId="taller-de-expresion"><TallerExpresion /></SutzModuleGuard>} />
            <Route path="/creatika/emprendimiento-en-el-aula" element={<SutzModuleGuard moduleId="emprendimiento-en-el-aula"><EmprendimientoAula /></SutzModuleGuard>} />
            <Route path="/emprendimiento-en-el-aula" element={<SutzModuleGuard moduleId="emprendimiento-en-el-aula"><EmprendimientoAula /></SutzModuleGuard>} />
            <Route path="/creatika/arte-terapia" element={<SutzModuleGuard moduleId="arte-terapia"><ArteTerapia /></SutzModuleGuard>} />
            <Route path="/arte-terapia" element={<SutzModuleGuard moduleId="arte-terapia"><ArteTerapia /></SutzModuleGuard>} />
            <Route path="/creatika/calendario-maya" element={<SutzModuleGuard moduleId="calendario-maya"><CalendarioMaya /></SutzModuleGuard>} />
            <Route path="/calendario-maya" element={<SutzModuleGuard moduleId="calendario-maya"><CalendarioMaya /></SutzModuleGuard>} />
            <Route path="/creatika/teatro" element={<SutzModuleGuard moduleId="teatro-escolar"><TeatroEscolar /></SutzModuleGuard>} />
            <Route path="/teatro" element={<SutzModuleGuard moduleId="teatro-escolar"><TeatroEscolar /></SutzModuleGuard>} />
            <Route path="/creatika/teoria-del-color" element={<SutzModuleGuard moduleId="teoria-del-color"><ColorTheory /></SutzModuleGuard>} />
            <Route path="/creatika/creacion-de-personajes" element={<SutzModuleGuard moduleId="creacion-personajes"><CreacionPersonajes /></SutzModuleGuard>} />
            <Route path="/creatika/creacion-personajes" element={<SutzModuleGuard moduleId="creacion-personajes"><CreacionPersonajes /></SutzModuleGuard>} />
            <Route path="/creacion-de-personajes" element={<SutzModuleGuard moduleId="creacion-personajes"><CreacionPersonajes /></SutzModuleGuard>} />
            <Route path="/creacion-personajes" element={<SutzModuleGuard moduleId="creacion-personajes"><CreacionPersonajes /></SutzModuleGuard>} />
            <Route path="/creatika/construyendo-el-personaje" element={<SutzModuleGuard moduleId="construyendo-el-personaje"><ConstruyendoPersonaje /></SutzModuleGuard>} />
            <Route path="/creatika/construyendo-personaje" element={<SutzModuleGuard moduleId="construyendo-el-personaje"><ConstruyendoPersonaje /></SutzModuleGuard>} />
            <Route path="/construyendo-el-personaje" element={<SutzModuleGuard moduleId="construyendo-el-personaje"><ConstruyendoPersonaje /></SutzModuleGuard>} />
            <Route path="/construyendo-personaje" element={<SutzModuleGuard moduleId="construyendo-el-personaje"><ConstruyendoPersonaje /></SutzModuleGuard>} />
            <Route path="/personajes" element={<SutzModuleGuard moduleId="construyendo-el-personaje"><ConstruyendoPersonaje /></SutzModuleGuard>} />
            <Route path="/creatika/codigo-docente" element={<SutzModuleGuard moduleId="codigo-docente"><CodigoDocente /></SutzModuleGuard>} />
            <Route path="/codigo-docente" element={<SutzModuleGuard moduleId="codigo-docente"><CodigoDocente /></SutzModuleGuard>} />
            <Route path="/creatika/codigo-estudiante" element={<SutzModuleGuard moduleId="codigo-estudiante"><CodigoEstudiante /></SutzModuleGuard>} />
            <Route path="/codigo-estudiante" element={<SutzModuleGuard moduleId="codigo-estudiante"><CodigoEstudiante /></SutzModuleGuard>} />
            <Route path="/juegos/maquina-de-cuentos" element={<SutzModuleGuard moduleId="maquina-de-cuentos"><StoryMachine /></SutzModuleGuard>} />
            <Route path="/juegos/sistema-solar" element={<SutzModuleGuard moduleId="sistema-solar"><SolarSystem /></SutzModuleGuard>} />
            <Route path="/juegos/secuencias-numericas" element={<SutzModuleGuard moduleId="secuencias-numericas"><NumberSequences /></SutzModuleGuard>} />
            <Route path="/juegos/teoria-del-color" element={<SutzModuleGuard moduleId="teoria-del-color"><ColorTheory /></SutzModuleGuard>} />
            <Route path="/universo-de-juracan" element={<Juracan />} />
            <Route path="/laboratorios" element={<SutzModuleGuard moduleId="laboratorios-home"><Laboratorios /></SutzModuleGuard>} />
            <Route path="/laboratorios/:labId" element={<SutzModuleGuard moduleId="laboratorios-home"><Laboratorios /></SutzModuleGuard>} />
            <Route path="/animacion-educativa" element={<SutzModuleGuard moduleId="lab-animacion"><Laboratorios /></SutzModuleGuard>} />
            <Route path="/animacion-educativa/inscripcion" element={<SutzModuleGuard moduleId="lab-animacion"><Laboratorios /></SutzModuleGuard>} />
            <Route path="/inscripcion-animacion" element={<SutzModuleGuard moduleId="lab-animacion"><Laboratorios /></SutzModuleGuard>} />
            <Route path="/robotica-educativa" element={<SutzModuleGuard moduleId="lab-robotica"><Laboratorios /></SutzModuleGuard>} />
            <Route path="/pensamiento-cientifico" element={<SutzModuleGuard moduleId="lab-cientifico"><Laboratorios /></SutzModuleGuard>} />
            <Route path="/creatika" element={<CreatikaHub />} />
            <Route path="/maquina-de-cuentos" element={<SutzModuleGuard moduleId="maquina-de-cuentos"><StoryMachine /></SutzModuleGuard>} />
            <Route path="/teoria-del-color" element={<SutzModuleGuard moduleId="teoria-del-color"><ColorTheory /></SutzModuleGuard>} />
            <Route path="/100tek" element={<SutzModuleGuard moduleId="secuencias-numericas"><NumberSequences /></SutzModuleGuard>} />
            <Route path="/secuencias-numericas" element={<SutzModuleGuard moduleId="secuencias-numericas"><NumberSequences /></SutzModuleGuard>} />
            <Route path="/sistema-solar" element={<SutzModuleGuard moduleId="sistema-solar"><SolarSystem /></SutzModuleGuard>} />
            <Route path="/gerencia" element={<Gerencia />} />
            <Route path="/gerencia/*" element={<Gerencia />} />
            <Route path="/100tek/secuencias-numericas" element={<SutzModuleGuard moduleId="secuencias-numericas"><NumberSequences /></SutzModuleGuard>} />
            <Route path="/100tek/teoria-del-color" element={<SutzModuleGuard moduleId="teoria-del-color"><ColorTheory /></SutzModuleGuard>} />
            <Route path="/100tek/sistema-solar" element={<SutzModuleGuard moduleId="sistema-solar"><SolarSystem /></SutzModuleGuard>} />
            <Route path="/100tek/atlas" element={<SutzModuleGuard moduleId="atlas-anatomia"><AtlasAnatomia /></SutzModuleGuard>} />
            <Route path="/atlas" element={<SutzModuleGuard moduleId="atlas-anatomia"><AtlasAnatomia /></SutzModuleGuard>} />
            <Route path="/atlas/*" element={<SutzModuleGuard moduleId="atlas-anatomia"><AtlasAnatomia /></SutzModuleGuard>} />
            <Route path="/anatomia" element={<SutzModuleGuard moduleId="atlas-anatomia"><AtlasAnatomia /></SutzModuleGuard>} />
            <Route path="/recursos/atlas" element={<SutzModuleGuard moduleId="atlas-anatomia"><AtlasAnatomia /></SutzModuleGuard>} />
            <Route path="/herramientas/teoria-del-color" element={<SutzModuleGuard moduleId="teoria-del-color"><ColorTheory /></SutzModuleGuard>} />
            <Route path="/gran-galeria" element={<SutzModuleGuard moduleId="gran-galeria"><GranGaleria /></SutzModuleGuard>} />
            <Route path="/galeria" element={<SutzModuleGuard moduleId="gran-galeria"><GranGaleria /></SutzModuleGuard>} />
            <Route path="/concursos-estudiantiles" element={<SutzModuleGuard moduleId="gran-galeria"><GranGaleria /></SutzModuleGuard>} />
            <Route path="/mercado" element={<MercadoRedirect />} />
            <Route path="/mercado/:productId" element={<MercadoRedirect />} />
            <Route path="/tienda" element={<MercadoRedirect />} />
            <Route path="/tienda/:productId" element={<MercadoRedirect />} />
            <Route path="/catalogo" element={<MercadoRedirect />} />
            <Route path="/contacto-qr" element={<ContactoQr />} />
            <Route path="/catalogo/:productId" element={<MercadoRedirect />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </main>

      {/* Footer (oculto en Sutz, Mercado y Atlas para experiencia inmersiva limpia) */}
      {!isSutzView && !isMercadoView && !isAtlasView && (
        <footer className="app-footer card-glass">
          <p>© 2026 Editorial Lluvia de Ideas. Todos los derechos reservados.</p>
        </footer>
      )}

      {/* AcademiaQR Dynamic Task Banner (Active only when referred from AcademiaQR) */}
      <AcademiaQrTaskBanner />

      {/* Banner de activación 1-Toque desde Telegram */}
      {autoUnlockBanner && (
        <div
          role="status"
          style={{
            position: 'fixed',
            top: '16px',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 9999,
            background: '#0f172a',
            border: '1px solid #10b981',
            color: '#34d399',
            padding: '12px 18px',
            borderRadius: '14px',
            fontWeight: 700,
            fontSize: '0.9rem',
            boxShadow: '0 12px 30px rgba(0,0,0,0.55)',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            maxWidth: '92vw',
          }}
        >
          <span>{autoUnlockBanner}</span>
          <button
            type="button"
            onClick={clearAutoUnlockBanner}
            style={{ color: '#e2e8f0', fontWeight: 800, cursor: 'pointer' }}
            aria-label="Cerrar aviso"
          >
            ✕
          </button>
        </div>
      )}

      {/* Floating Action Buttons (Audio & WhatsApp - Ocultos en Sutz, Mercado y Atlas para no tapar contenido) */}
      {!isSutzView && !isMercadoView && !isAtlasView && (
        <div className="floating-action-buttons">
          {/* Floating Sound Toggle */}
          <SoundToggle />

          {/* Floating Cart Button */}
          {cart.length > 0 && (
            <button 
              className="floating-btn floating-cart-btn animate-zoom-in"
              onClick={() => navigateTo('/libros')}
              aria-label="Ver carrito"
            >
              <span className="floating-icon">🛒</span>
              <span className="floating-badge">{cart.length}</span>
            </button>
          )}
          
          {/* Floating WhatsApp Button */}
          <div className="whatsapp-floating-wrapper">
            <div className="whatsapp-tooltip">¿Necesitas ayuda? Escríbenos</div>
            <a 
              href={CONTACT.whatsappUrl}
              target="_blank" 
              rel="noopener noreferrer" 
              className="floating-btn floating-whatsapp-btn"
              aria-label="Contactar por WhatsApp"
            >
              <span className="floating-icon">
                <svg viewBox="0 0 24 24" width="32" height="32" fill="currentColor">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.549 4.142 1.594 5.945L.057 24l6.326-1.666a11.844 11.844 0 005.666 1.442h.005c6.556 0 11.892-5.335 11.895-11.893a11.82 11.82 0 00-3.48-8.413Z" />
                </svg>
              </span>
            </a>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
