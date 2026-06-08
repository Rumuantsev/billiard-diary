import type { User } from '../types/domain';

const TOKEN_KEY = 'billiardDiaryToken';
const USER_KEY = 'billiardDiaryUser';

export interface AuthState {
  token: string | null;
  user: User | null;
  isReady: boolean;
}

export function readStoredAuth(): AuthState {
  const token = localStorage.getItem(TOKEN_KEY);
  const userRaw = localStorage.getItem(USER_KEY);

  if (!token || !userRaw) {
    return { token: null, user: null, isReady: true };
  }

  try {
    return { token, user: JSON.parse(userRaw) as User, isReady: true };
  } catch {
    clearStoredAuth();
    return { token: null, user: null, isReady: true };
  }
}

export function writeStoredAuth(token: string, user: User) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearStoredAuth() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}
