import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import '@fontsource/atkinson-hyperlegible/400.css';
import '@fontsource/atkinson-hyperlegible/700.css';
import '@fontsource/lexend/600.css';
import '@fontsource/lexend/700.css';
import '@fontsource/lexend/800.css';
import './styles.css';
import { KIOSK } from './lib/urlParams.js';
import AppPage from './pages/AppPage.jsx';
import Layout from './components/layout/Layout.jsx';
import HomePage from './pages/HomePage.jsx';
import HowItWorksPage from './pages/HowItWorksPage.jsx';
import AboutPage from './pages/AboutPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';

// URL lama seperti /?mode=video (dipakai untuk pameran, lihat README) tetap berfungsi:
// dialihkan ke /aplikasi dengan parameter yang sama, bukan menampilkan halaman Beranda.
function HomeOrRedirect() {
  const location = useLocation();
  const mode = new URLSearchParams(location.search).get('mode');
  if (mode === 'camera' || mode === 'video') return <Navigate to={`/aplikasi${location.search}`} replace />;
  return <HomePage />;
}

function Root() {
  if (KIOSK) return <AppPage />;
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<HomeOrRedirect />} />
          <Route path="/aplikasi" element={<AppPage />} />
          <Route path="/cara-kerja" element={<HowItWorksPage />} />
          <Route path="/tentang" element={<AboutPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

createRoot(document.getElementById('root')).render(<Root />);
