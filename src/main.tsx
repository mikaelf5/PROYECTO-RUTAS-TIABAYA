import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, HashRouter, Route, Routes } from 'react-router-dom';
import '@fontsource/anton/latin-400.css';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-700.css';
import '@fontsource/jetbrains-mono/latin-500.css';
import '@fontsource/jetbrains-mono/latin-700.css';
import './scss/bootstrap-theme.scss';
import 'bootstrap-icons/font/bootstrap-icons.css';
import 'bootstrap';
import './styles.css';
import { applyStoredTheme } from './components/ThemeToggle';
import Layout from './components/Layout';
import About from './pages/About';
import Control from './pages/Control';
import Home from './pages/Home';
import LiveMap from './pages/LiveMap';
import Panel from './pages/Panel';
import RoutesPage from './pages/Routes';
import Stops from './pages/Stops';
import NotFound from './pages/NotFound';
import { store } from './sim/store';

applyStoredTheme();

// Acceso de depuración/automatización (usado por el script de capturas de pantalla).
(window as unknown as { __tiabayaSim: typeof store }).__tiabayaSim = store;

// Para publicar como página estática sin servidor (vista previa), compilar con VITE_HASH_ROUTER=1.
const Router = import.meta.env.VITE_HASH_ROUTER ? HashRouter : BrowserRouter;

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <Router>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="mapa" element={<LiveMap />} />
          <Route path="rutas" element={<RoutesPage />} />
          <Route path="rutas/:id" element={<RoutesPage />} />
          <Route path="paraderos" element={<Stops />} />
          <Route path="paraderos/:id" element={<Stops />} />
          <Route path="panel" element={<Panel />} />
          <Route path="panel/:id" element={<Panel />} />
          <Route path="control" element={<Control />} />
          <Route path="acerca" element={<About />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </Router>
  </React.StrictMode>,
);
