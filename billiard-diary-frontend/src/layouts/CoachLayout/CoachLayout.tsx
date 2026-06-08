import { lazy, Suspense, useState } from 'react';
import { NavLink, Navigate, Route, Routes } from 'react-router-dom';
import type { User } from '../../shared/types/domain';

const AthleteDetailPage = lazy(() => import('../../pages/AthleteDetailPage/AthleteDetailPage').then(({ AthleteDetailPage }) => ({ default: AthleteDetailPage })));
const AthletesPage = lazy(() => import('../../pages/AthletesPage/AthletesPage').then(({ AthletesPage }) => ({ default: AthletesPage })));
const AnalyticsPage = lazy(() => import('../../pages/AnalyticsPage/AnalyticsPage').then(({ AnalyticsPage }) => ({ default: AnalyticsPage })));
const CalendarPage = lazy(() => import('../../pages/CalendarPage/CalendarPage').then(({ CalendarPage }) => ({ default: CalendarPage })));
const CreateTrainingPage = lazy(() => import('../../pages/CreateTrainingPage/CreateTrainingPage').then(({ CreateTrainingPage }) => ({ default: CreateTrainingPage })));
const ExerciseDetailPage = lazy(() => import('../../pages/ExerciseDetailPage/ExerciseDetailPage').then(({ ExerciseDetailPage }) => ({ default: ExerciseDetailPage })));
const ExerciseEditPage = lazy(() => import('../../pages/ExerciseEditPage/ExerciseEditPage').then(({ ExerciseEditPage }) => ({ default: ExerciseEditPage })));
const ExercisesPage = lazy(() => import('../../pages/ExercisesPage/ExercisesPage').then(({ ExercisesPage }) => ({ default: ExercisesPage })));
const GroupDetailPage = lazy(() => import('../../pages/GroupDetailPage/GroupDetailPage').then(({ GroupDetailPage }) => ({ default: GroupDetailPage })));
const GroupsPage = lazy(() => import('../../pages/GroupsPage/GroupsPage').then(({ GroupsPage }) => ({ default: GroupsPage })));
const LibraryPage = lazy(() => import('../../pages/LibraryPage/LibraryPage').then(({ LibraryPage }) => ({ default: LibraryPage })));
const TrainingDetailsPage = lazy(() => import('../../pages/TrainingDetailsPage/TrainingDetailsPage').then(({ TrainingDetailsPage }) => ({ default: TrainingDetailsPage })));

interface CoachLayoutProps {
  user: User;
  token: string;
  onLogout: () => void;
}

export function CoachLayout({ user, token, onLogout }: CoachLayoutProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="coach-shell">
      <aside className={`app-sidebar ${menuOpen ? 'open' : ''}`}>
        <div className="brand-block">
          <span className="brand-mark">BD</span>
          <div>
            <strong>Дневник бильярда</strong>
            <small>Кабинет тренера</small>
          </div>
        </div>

        <nav className="side-nav" onClick={() => setMenuOpen(false)}>
          <NavLink to="/" end>
            Календарь
          </NavLink>
          <NavLink to="/exercises">Упражнения</NavLink>
          <NavLink to="/library">Библиотека</NavLink>
          <NavLink to="/athletes">Спортсмены</NavLink>
          <NavLink to="/groups">Группы</NavLink>
          <NavLink to="/analytics">Аналитика</NavLink>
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
            <Route path="/" element={<CalendarPage token={token} />} />
            <Route path="/calendar/new/:date" element={<CreateTrainingPage token={token} />} />
            <Route path="/calendar/:type/:id" element={<TrainingDetailsPage token={token} user={user} />} />
            <Route path="/exercises" element={<ExercisesPage token={token} />} />
            <Route path="/library" element={<LibraryPage token={token} />} />
            <Route path="/library/exercises/:id/edit" element={<ExerciseEditPage token={token} />} />
            <Route path="/library/exercises/:id" element={<ExerciseDetailPage token={token} />} />
            <Route path="/athletes" element={<AthletesPage token={token} />} />
            <Route path="/athletes/:id" element={<AthleteDetailPage token={token} />} />
            <Route path="/groups" element={<GroupsPage token={token} />} />
            <Route path="/groups/:id" element={<GroupDetailPage token={token} />} />
            <Route path="/analytics" element={<AnalyticsPage token={token} />} />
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