import { Outlet } from 'react-router-dom';
import Navbar from './Navbar.jsx';
import Footer from './Footer.jsx';

export default function Layout() {
  return (
    <>
      <a href="#main" className="skip-link">Langsung ke konten</a>
      <Navbar />
      <main id="main" tabIndex={-1}><Outlet /></main>
      <Footer />
    </>
  );
}
