'use client';

import { useEffect, useRef } from 'react';
import { useAuthStore } from '@/store/authStore';
import { authApi, setAccessToken } from '@/lib/api';

/**
 * Runs once at app boot (inside any authenticated layout).
 * Calls /auth/refresh (uses httpOnly cookie) to get a new access token.
 * On success → stores token in memory + populates Zustand user.
 * On failure → clears auth state (middleware will redirect to /login).
 */
export function AuthHydrator() {
  const { setAuth, clearAuth, isAuthenticated: _isAuthenticated, user: _user } = useAuthStore();
  const ran = useRef(false);

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;

    // If we already have user in sessionStorage (didn't refresh) but no access
    // token in memory, silently re-fetch it.
    async function hydrate() {
      try {
        const res = await authApi.refresh();
        const newToken = res.data.accessToken;
        setAccessToken(newToken);
        // Fetch fresh user profile
        const meRes = await authApi.me();
        const freshUser = meRes.data.user as Parameters<typeof setAuth>[0];
        setAuth(freshUser, newToken);
      } catch {
        // Refresh failed (cookie expired / revoked) — clear local state
        setAccessToken(null);
        clearAuth();
        // Middleware will catch the next navigation
      }
    }

    void hydrate();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return null;
}
