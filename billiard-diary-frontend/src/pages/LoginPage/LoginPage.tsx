import { useState } from 'react';
import type { FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { login } from '../../shared/api/auth';
import type { User } from '../../shared/types/domain';

export function LoginPage({ onLogin }: { onLogin: (token: string, user: User) => void }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const reason = (location.state as { reason?: string } | null)?.reason;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const data = await login({ email, password });

      if (data.user.role !== 'admin' && data.user.role !== 'coach' && data.user.role !== 'athlete') {
        setError('Нет доступа к приложению.');
        return;
      }

      onLogin(data.accessToken, data.user);
      navigate('/', { replace: true });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Не удалось войти');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="login-page">
      <section className="login-panel">
        <div>
          <p className="eyebrow">Billiard Diary</p>
          <h1>Вход в дневник</h1>
          <p className="login-copy">Введите почту и пароль, чтобы продолжить.</p>
        </div>

        <form className="login-form" onSubmit={submit}>
          {reason === 'unsupported_role' && <div className="alert error">Нет доступа к этому разделу.</div>}
          {reason === 'session_expired' && <div className="alert error">Сессия истекла. Войдите снова.</div>}
          {error && <div className="alert error">{error}</div>}

          <label>
            Email
            <input
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              type="email"
              autoComplete="email"
              placeholder="example@mail.ru"
            />
          </label>
          <label>
            Пароль
            <span className="password-field">
              <input
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                type={isPasswordVisible ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Введите пароль"
              />
              <button
                className="password-toggle"
                type="button"
                onClick={() => setIsPasswordVisible((value) => !value)}
                aria-label={isPasswordVisible ? 'Скрыть пароль' : 'Показать пароль'}
              >
                {isPasswordVisible ? 'Скрыть' : 'Показать'}
              </button>
            </span>
          </label>
          <button className="primary-button" disabled={isLoading}>
            {isLoading ? 'Входим...' : 'Войти'}
          </button>
        </form>
      </section>
    </main>
  );
}
