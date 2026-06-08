import type { ApiError } from '../types/api';

export const API_BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';

// Backend errors are normalized here so pages can show user-friendly messages.
function getFriendlyErrorMessage(path: string, status: number, error: ApiError) {
  const rawMessage = `${error.message ?? ''}`.toLowerCase();
  const code = error.code;

  if (path === '/auth/login' || code === 'invalid_credentials' || rawMessage.includes('invalid email or password')) {
    return 'Неверный логин или пароль.';
  }

  if (status === 401 || code === 'unauthorized' || code === 'invalid_token' || rawMessage.includes('jwt')) {
    return 'Сессия истекла. Войдите снова.';
  }

  if (status === 403 || code === 'forbidden') {
    return 'Недостаточно прав для выполнения действия.';
  }

  if (status === 404 || code === 'not_found') {
    return 'Запрошенные данные не найдены.';
  }

  if (code === 'unique_violation' || rawMessage.includes('unique')) {
    return 'Такая запись уже существует.';
  }

  if (rawMessage.includes('validation') || code === 'validation_error') {
    return 'Проверьте заполненные данные.';
  }

  if (status >= 500) {
    return 'Ошибка сервера. Попробуйте позже.';
  }

  return error.message || error.code || 'Не удалось выполнить запрос.';
}

export async function apiFetch<T>(path: string, token: string | null, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  // Some endpoints may return an empty body, especially after DELETE requests.
  const data = (await response.json().catch(() => ({ ok: false, message: 'Пустой ответ сервера' }))) as T | ApiError;

  if (!response.ok) {
    const error = data as ApiError;
    throw new Error(getFriendlyErrorMessage(path, response.status, error));
  }

  return data as T;
}
