import { lazy, Suspense, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { getCurrentUser } from './shared/api/auth';
import { clearStoredAuth, readStoredAuth, writeStoredAuth } from './shared/auth/authStorage';
import type { AuthState } from './shared/auth/authStorage';
import type { User } from './shared/types/domain';
import './App.css';

const AdminLayout = lazy(() => import('./layouts/AdminLayout/AdminLayout').then(({ AdminLayout }) => ({ default: AdminLayout })));
const AthleteLayout = lazy(() => import('./layouts/AthleteLayout/AthleteLayout').then(({ AthleteLayout }) => ({ default: AthleteLayout })));
const CoachLayout = lazy(() => import('./layouts/CoachLayout/CoachLayout').then(({ CoachLayout }) => ({ default: CoachLayout })));
const HeathPage = lazy(() => import('./pages/HeathPage/HeathPage').then(({ HeathPage }) => ({ default: HeathPage })));
const LoginPage = lazy(() => import('./pages/LoginPage/LoginPage').then(({ LoginPage }) => ({ default: LoginPage })));

function App() {
  const [auth, setAuth] = useState<AuthState>(() => readStoredAuth());
  const [sessionExpired, setSessionExpired] = useState(false);

  const login = (token: string, user: User) => {
    setSessionExpired(false);
    writeStoredAuth(token, user);
    setAuth({ token, user, isReady: true });
  };

  const logout = () => {
    setSessionExpired(false);
    clearStoredAuth();
    setAuth({ token: null, user: null, isReady: true });
  };

  useEffect(() => {
    const token = auth.token;
    if (!token) return;

    getCurrentUser(token)
      .then((currentUser) => {
        writeStoredAuth(token, currentUser);
        setAuth({ token, user: currentUser, isReady: true });
      })
      .catch(() => {
        clearStoredAuth();
        setSessionExpired(true);
        setAuth({ token: null, user: null, isReady: true });
      });
  }, [auth.token]);

  if (!auth.isReady) {
    return <RouteFallback />;
  }

  return (
    <BrowserRouter>
      <Suspense fallback={<RouteFallback />}>
        <Routes>
          <Route path="/login" element={<LoginPage onLogin={login} />} />
          <Route path="/heath" element={<HeathPage />} />
          <Route
            path="/*"
            element={
              <RequireAuthenticated auth={auth} sessionExpired={sessionExpired}>
                <RoleLayout auth={auth} onLogout={logout} />
              </RequireAuthenticated>
            }
          />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}

function RouteFallback() {
  return <div className="boot-screen">Загрузка...</div>;
}

function RequireAuthenticated({ auth, sessionExpired, children }: { auth: AuthState; sessionExpired: boolean; children: ReactNode }) {
  const location = useLocation();

  if (!auth.token || !auth.user) {
    return <Navigate to="/login" replace state={{ from: location.pathname, reason: sessionExpired ? 'session_expired' : undefined }} />;
  }

  return children;
}

function RoleLayout({ auth, onLogout }: { auth: AuthState; onLogout: () => void }) {
  const token = auth.token as string;
  const user = auth.user as User;

  if (user.role === 'admin') {
    return <AdminLayout user={user} token={token} onLogout={onLogout} />;
  }

  if (user.role === 'coach') {
    return <CoachLayout user={user} token={token} onLogout={onLogout} />;
  }

  if (user.role === 'athlete') {
    return <AthleteLayout user={user} token={token} onLogout={onLogout} />;
  }

  return <Navigate to="/login" replace state={{ reason: 'unsupported_role' }} />;
}

export default App;