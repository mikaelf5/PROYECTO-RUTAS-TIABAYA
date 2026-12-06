import { useEffect } from 'react';
import { Offcanvas } from 'bootstrap';
import { NavLink, Outlet, useLocation, useSearchParams } from 'react-router-dom';
import SimControls from './SimControls';
import ThemeToggle from './ThemeToggle';
import { Icon } from './ui';

const NAV = [
  { to: '/', label: 'Inicio', short: 'Inicio', icon: 'home', end: true },
  { to: '/mapa', label: 'Mapa en vivo', short: 'Mapa', icon: 'map' },
  { to: '/rutas', label: 'Rutas', short: 'Rutas', icon: 'route' },
  { to: '/paraderos', label: 'Paraderos', short: 'Paraderos', icon: 'stop' },
  { to: '/panel', label: 'Panel electrónico', short: 'Panel', icon: 'panel' },
  { to: '/control', label: 'Centro de control', short: 'Control', icon: 'control' },
  { to: '/acerca', label: 'Acerca del proyecto', short: 'Acerca', icon: 'info' },
];
/** Accesos de la barra inferior en celulares (el resto queda en el menú lateral). */
const BOTTOM = ['/', '/mapa', '/paraderos', '/panel', '/control'];

function Brand() {
  return (
    <NavLink to="/" className="navbar-brand brand d-flex align-items-center gap-2 me-auto me-lg-4" aria-label="Tiabaya en Ruta — inicio">
      <svg viewBox="0 0 64 64" width="38" height="38" aria-hidden="true" className="flex-none brand__logo">
        <rect width="64" height="64" rx="18" fill="currentColor" />
        <path d="M14 42c8-20 28-20 36 0" stroke="#d92d20" strokeWidth="6" fill="none" strokeLinecap="round" />
        <circle cx="14" cy="42" r="5.5" fill="#ece9e2" />
        <circle cx="50" cy="42" r="5.5" fill="#ece9e2" />
        <circle cx="32" cy="27" r="5.5" fill="#d92d20" />
      </svg>
      <span className="d-flex flex-column lh-1">
        <span className="brand__name">Tiabaya en Ruta</span>
        <span className="brand__tag d-none d-sm-block">Tu bus, en tiempo real</span>
      </span>
    </NavLink>
  );
}

export default function Layout() {
  const [params] = useSearchParams();
  const loc = useLocation();
  const presentation = params.get('modo') === 'presentacion';

  // Al navegar, cerrar el menú lateral (offcanvas) y volver arriba.
  useEffect(() => {
    const el = document.getElementById('menuPrincipal');
    if (el) Offcanvas.getInstance(el)?.hide();
    window.scrollTo({ top: 0 });
  }, [loc.pathname]);

  if (presentation) return <Outlet />;
  return (
    <div className="app d-flex flex-column min-vh-100">
      <header className="app-header">
        <nav className="navbar app-navbar" aria-label="Cabecera">
          <div className="container-xxl flex-wrap flex-md-nowrap gap-2">
            <Brand />
            <SimControls />
            <ThemeToggle className="d-none d-lg-block" />
            <button className="btn btn-header d-lg-none" type="button" data-bs-toggle="offcanvas" data-bs-target="#menuPrincipal" aria-controls="menuPrincipal" aria-label="Abrir menú">
              <Icon name="menu" size={22} />
            </button>
          </div>
        </nav>
        <div className="app-subnav">
          <div className="offcanvas-lg offcanvas-end app-offcanvas" tabIndex={-1} id="menuPrincipal" aria-labelledby="menuPrincipalLabel">
            <div className="offcanvas-header">
              <h5 className="offcanvas-title" id="menuPrincipalLabel">
                Menú
              </h5>
              <button type="button" className="btn-close" data-bs-dismiss="offcanvas" data-bs-target="#menuPrincipal" aria-label="Cerrar" />
            </div>
            <div className="offcanvas-body">
              <div className="container-xxl px-lg-3 px-0">
                <ul className="nav app-nav flex-column flex-lg-row flex-nowrap" aria-label="Secciones">
                  {NAV.map((n) => (
                    <li className="nav-item" key={n.to}>
                      <NavLink to={n.to} end={n.end} className={({ isActive }) => `nav-link d-flex align-items-center gap-2 ${isActive ? 'active' : ''}`}>
                        <Icon name={n.icon} size={16} />
                        {n.label}
                      </NavLink>
                    </li>
                  ))}
                </ul>
                <div className="d-lg-none mt-4 pt-3 border-top">
                  <div className="small text-body-secondary mb-2">Apariencia</div>
                  <ThemeToggle inMenu />
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="sim-banner" role="note">
        <div className="container-xxl d-flex gap-2 align-items-center">
          <span className="sim-banner__dot" aria-hidden="true" />
          <span>
            Prototipo académico · datos simulados
            <span className="d-none d-md-inline"> · Los tiempos de llegada son de demostración</span>
          </span>
        </div>
      </div>

      <main className="main flex-grow-1">
        <div className="container-xxl py-3 py-lg-4">
          <Outlet />
        </div>
      </main>

      <footer className="app-footer border-top py-4 mt-auto">
        <div className="container-xxl d-flex flex-column flex-md-row gap-2 justify-content-between small text-body-secondary">
          <div>
            <strong className="text-body">Tiabaya en Ruta</strong> · Prototipo académico de innovación · Tiabaya, Arequipa, Perú
          </div>
          <div>Mapa base © Esri · colaboradores de OpenStreetMap</div>
        </div>
      </footer>

      <nav className="bottom-nav d-lg-none" aria-label="Accesos rápidos">
        {NAV.filter((n) => BOTTOM.includes(n.to)).map((n) => (
          <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => `bottom-nav__item ${isActive ? 'active' : ''}`}>
            <Icon name={n.icon} size={20} />
            <span>{n.short}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
