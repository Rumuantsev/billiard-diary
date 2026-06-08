import { lazy, Suspense, useState } from 'react';
import { NavLink, Navigate, Route, Routes } from 'react-router-dom';
import type { User } from '../../shared/types/domain';

const AdminCoachesPage = lazy(() => import('../../pages/AdminCoachesPage/AdminCoachesPage').then(({ AdminCoachesPage }) => ({ default: AdminCoachesPage })));

interface AdminLayoutProps {
  user: User;
  token: string;
  onLogout: () => void;
}

export function AdminLayout({ user, token, onLogout }: AdminLayoutProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="coach-shell">
      <aside className={`app-sidebar ${menuOpen ? 'open' : ''}`}>
        <div className="brand-block">
          <span className="brand-mark">BD</span>
          <div>
            <strong>Дневник бильярда</strong>
            <small>Кабинет администратора</small>
          </div>
        </div>

        <nav className="side-nav" onClick={() => setMenuOpen(false)}>
          <NavLink to="/" end>
            Тренеры
          </NavLink>
        </nav>

        <div className="sidebar-footer">
          <div>
            <strong>{user.name}</strong>
            <small>{user.email}</small>
          </div>
          <button className="ghost-button" onClick={onLogout}>
            Выйти
          </button>
        </div>
      </aside>

      <div className="app-main">
        <header className="mobile-header">
          <button className="icon-button" onClick={() => setMenuOpen((value) => !value)} aria-label="Открыть меню">
            ☰
          </button>
          <strong>Дневник бильярда</strong>
        </header>

        <Suspense fallback={<PageFallback />}>
          <Routes>
            <Route path="/" element={<AdminCoachesPage token={token} />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </div>
    </div>
  );
}

function PageFallback() {
  return (
    <main className="page">
      <div className="empty-state">Загрузка...</div>
    </main>
  );
}