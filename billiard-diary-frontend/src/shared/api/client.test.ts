import { afterEach, describe, expect, it, vi } from 'vitest';
import { API_BASE_URL, apiFetch } from './client';

describe('apiFetch', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('adds json content type and jwt token when request has a body', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ ok: true }),
    });
    vi.stubGlobal('fetch', fetchMock);

    await apiFetch('/groups', 'jwt-token', { method: 'POST', body: JSON.stringify({ name: 'Junior A' }) });

    expect(fetchMock).toHaveBeenCalledWith(`${API_BASE_URL}/groups`, expect.objectContaining({
      method: 'POST',
      headers: expect.objectContaining({
        'Content-Type': 'application/json',
        Authorization: 'Bearer jwt-token',
      }),
    }));
  });

  it('converts backend login errors to a readable message', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({ message: 'Invalid email or password' }),
    }));

    await expect(apiFetch('/auth/login', null, { method: 'POST' })).rejects.toThrow('Неверный логин или пароль.');
  });
});
