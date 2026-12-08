import { lazy, Suspense, useEffect, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import NavBar from './components/NavBar';
import ProtectedRoute from './components/ProtectedRoute';
import Loading from './components/Loading';
import LoginPage from './pages/LoginPage';
import BookParcelPage from './pages/BookParcelPage';
import MyParcelsPage from './pages/MyParcelsPage';

const AgentPanel = lazy(() => import('./pages/AgentPanel'));
const AdminPanel = lazy(() => import('./pages/AdminPanel'));

export default function App() {
  const [theme, setTheme] = useState(() => localStorage.getItem('swiftparcel-theme') || 'light');

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
    localStorage.setItem('swiftparcel-theme', theme);
    document.querySelector('meta[name="theme-color"]')?.setAttribute(
      'content',
      theme === 'dark' ? '#0d1421' : '#f5f7fb'
    );
  }, [theme]);

  return (
    <div className="site-frame">
      <NavBar theme={theme} onToggleTheme={() => setTheme((current) => current === 'dark' ? 'light' : 'dark')} />
      <Routes>
        <Route path="/" element={<LoginPage />} />
        <Route element={<ProtectedRoute roles={['customer']} />}>
          <Route path="/book" element={<BookParcelPage />} />
          <Route path="/my-parcels" element={<MyParcelsPage />} />
        </Route>
        <Route element={<ProtectedRoute roles={['agent']} />}>
          <Route path="/agent" element={<Suspense fallback={<main className="app-shell"><Loading>Loading agent tools…</Loading></main>}><AgentPanel /></Suspense>} />
        </Route>
        <Route element={<ProtectedRoute roles={['admin']} />}>
          <Route path="/admin" element={<Suspense fallback={<main className="app-shell"><Loading>Loading admin dashboard…</Loading></main>}><AdminPanel /></Suspense>} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  );
}
