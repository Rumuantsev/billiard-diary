import { lazy, Suspense, useState } from 'react';
import { NavLink, Navigate, Route, Routes } from 'react-router-dom';
import type { User } from '../../shared/types/domain';

const AthleteHistoryPage = lazy(() => import('../../pages/AthleteHistoryPage/AthleteHistoryPage').then(({ AthleteHistoryPage }) => ({ default: AthleteHistoryPage })));
const AthleteResultExercisePage = lazy(() => import('../../pages/AthleteResultExercisePage/AthleteResultExercisePage').then(({ AthleteResultExercisePage }) => ({ default: AthleteResultExercisePage })));
const AthleteTodayPage = lazy(() => import('../../pages/AthleteTodayPage/AthleteTodayPage').then(({ AthleteTodayPage }) => ({ default: AthleteTodayPage })));
const AthleteTrainingPage = lazy(() => import('../../pages/AthleteTrainingPage/AthleteTrainingPage').then(({ AthleteTrainingPage }) => ({ default: AthleteTrainingPage })));
const AthleteTrainingResultsPage = lazy(() => import('../../pages/AthleteTrainingResultsPage/AthleteTrainingResultsPage').then(({ AthleteTrainingResultsPage }) => ({ default: AthleteTrainingResultsPage })));

interface AthleteLayoutProps {
  user: User;
  token: string;
  onLogout: () => void;
}

export function AthleteLayout({ user, token, onLogout }: AthleteLayoutProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="coach-shell">
      <aside className={`app-sidebar ${menuOpen ? 'open' : ''}`}>
        <div className="brand-block">
          <span className="brand-mark">BD</span>
          <div>
            <strong>Дневник бильярда</strong>
            <small>Кабинет спортсмена</small>
          </div>
        </div>

        <nav className="side-nav" onClick={() => setMenuOpen(false)}>
          <NavLink to="/" end>
            Сегодня
          </NavLink>
          <NavLink to="/history">История</NavLink>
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
            <Route path="/" element={<AthleteTodayPage token={token} user={user} />} />
            <Route path="/history" element={<AthleteHistoryPage token={token} />} />
            <Route path="/trainings/:id" element={<AthleteTrainingPage token={token} />} />
            <Route path="/trainings/:id/results/:itemId" element={<AthleteResultExercisePage token={token} />} />
            <Route path="/trainings/:id/results" element={<AthleteTrainingResultsPage token={token} />} />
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