'use client';

import { useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore, AuthUser } from '@/store/authStore';
import { authApi, setAccessToken, ApiError } from '@/lib/api';

export function useAuth() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading, error, setAuth, clearAuth, setLoading, setError } =
    useAuthStore();

  const login = useCallback(
    async (email: string, password: string) => {
      setLoading(true);
      setError(null);
      try {
        const res = await authApi.login({ email, password });
        const { user: rawUser, accessToken } = res.data as { user: AuthUser; accessToken: string };
        setAccessToken(accessToken);
        setAuth(rawUser, accessToken);

        // Role-based redirect
        if (rawUser.role === 'ADMIN') {
          router.push('/dashboard');
        } else {
          router.push('/my-dashboard');
        }
      } catch (err) {
        const message = err instanceof ApiError ? err.message : 'Login failed';
        setError(message);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [router, setAuth, setError, setLoading],
  );

  const register = useCallback(
    async (firstName: string, lastName: string, email: string, password: string) => {
      setLoading(true);
      setError(null);
      try {
        const res = await authApi.register({ firstName, lastName, email, password });
        const { user: rawUser, accessToken } = res.data as { user: AuthUser; accessToken: string };
        setAccessToken(accessToken);
        setAuth(rawUser, accessToken);
        // New registrations are always PORTAL_USER
        router.push('/my-dashboard');
      } catch (err) {
        const message = err instanceof ApiError ? err.message : 'Registration failed';
        setError(message);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [router, setAuth, setError, setLoading],
  );

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      // Ignore server errors on logout — local session is cleared regardless
    } finally {
      setAccessToken(null);
      clearAuth();
      router.push('/login');
    }
  }, [router, clearAuth]);

  return { user, isAuthenticated, isLoading, error, login, register, logout };
}
