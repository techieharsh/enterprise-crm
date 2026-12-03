'use client';

import { useEffect, useRef } from 'react';
import { IDLE_TIMEOUT_MS } from '@/lib/session-token';

const AUTH_EVENT_STORAGE_KEY = 'crm_auth_event';
const LAST_ACTIVITY_STORAGE_KEY = 'crm_last_activity';
const ACTIVITY_THROTTLE_MS = 5_000;
const HEARTBEAT_INTERVAL_MS = 15_000;
const SLEEP_GAP_THRESHOLD_MS = 60_000;
const SERVER_CHECK_MIN_GAP_MS = 5_000;

export function notifyAuthChange(
  type: 'login' | 'logout' | 'password_changed',
  userId?: string,
  role?: string
) {
  try {
    const now = Date.now();
    if (type === 'login') {
      window.localStorage.setItem(LAST_ACTIVITY_STORAGE_KEY, String(now));
    } else {
      window.localStorage.removeItem(LAST_ACTIVITY_STORAGE_KEY);
    }
    window.localStorage.setItem(
      AUTH_EVENT_STORAGE_KEY,
      JSON.stringify({ type, userId, role, ts: now })
    );
  } catch {
    // ignore storage access errors
  }
}

interface SessionGuardProps {
  userId: string;
  userRole: string;
}

export function SessionGuard({ userId, userRole }: SessionGuardProps) {
  const lastActivityRef = useRef<number>(Date.now());
  const lastTickRef = useRef<number>(Date.now());
  const lastServerCheckRef = useRef<number>(Date.now());
  const isRedirectingRef = useRef<boolean>(false);

  useEffect(() => {
    const now = Date.now();
    lastActivityRef.current = now;
    lastTickRef.current = now;
    lastServerCheckRef.current = now;

    try {
      window.localStorage.setItem(LAST_ACTIVITY_STORAGE_KEY, String(now));
    } catch {
      // ignore
    }

    const triggerLogoutRedirect = async (reason: 'idle_timeout' | 'session_expired' | 'logged_out') => {
      if (isRedirectingRef.current) return;
      isRedirectingRef.current = true;
      try {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ reason }),
        });
      } catch {
        // proceed with redirect even if offline
      }
      notifyAuthChange('logout');
      window.location.replace(`/login?reason=${reason}`);
    };

    const verifyWithServer = async (force = false) => {
      if (isRedirectingRef.current) return;
      const currentNow = Date.now();
      if (!force && currentNow - lastServerCheckRef.current < SERVER_CHECK_MIN_GAP_MS) {
        return;
      }
      lastServerCheckRef.current = currentNow;

      // Check local idle / sleep threshold first
      if (currentNow - lastActivityRef.current >= IDLE_TIMEOUT_MS) {
        await triggerLogoutRedirect('idle_timeout');
        return;
      }

      try {
        const res = await fetch('/api/auth/session', { cache: 'no-store' });
        if (res.status === 401) {
          let reason: 'idle_timeout' | 'session_expired' = 'session_expired';
          try {
            const errData = await res.json();
            if (errData?.reason === 'idle_timeout') {
              reason = 'idle_timeout';
            }
          } catch {
            // default to session_expired
          }
          await triggerLogoutRedirect(reason);
          return;
        }

        if (res.ok) {
          const data = await res.json();
          if (data?.user && (data.user.id !== userId || data.user.role !== userRole)) {
            isRedirectingRef.current = true;
            window.location.replace(data.user.role === 'CLIENT_USER' ? '/portal' : '/');
          }
        }
      } catch {
        // transient network issue while offline/waking up; do not force-logout blindly
      }
    };

    const recordActivity = () => {
      if (isRedirectingRef.current) return;
      const currentNow = Date.now();

      // If the user was idle/sleeping past IDLE_TIMEOUT_MS before moving the mouse/pressing a key,
      // expire the session immediately instead of extending it!
      if (currentNow - lastActivityRef.current >= IDLE_TIMEOUT_MS) {
        void triggerLogoutRedirect('idle_timeout');
        return;
      }

      if (currentNow - lastActivityRef.current >= ACTIVITY_THROTTLE_MS) {
        lastActivityRef.current = currentNow;
        try {
          window.localStorage.setItem(LAST_ACTIVITY_STORAGE_KEY, String(currentNow));
        } catch {
          // ignore
        }
      }
    };

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'hidden') return;
      void verifyWithServer(true);
    };

    const handlePageShow = (event: PageTransitionEvent) => {
      // On bfcache restore (e.g. Back button after logout or wake), always force server check
      void verifyWithServer(Boolean(event.persisted) || true);
    };

    const handleStorage = (event: StorageEvent) => {
      if (event.key === LAST_ACTIVITY_STORAGE_KEY && event.newValue) {
        const parsed = Number(event.newValue);
        if (!Number.isNaN(parsed) && parsed > lastActivityRef.current) {
          lastActivityRef.current = parsed;
        }
        return;
      }

      if (event.key === AUTH_EVENT_STORAGE_KEY && event.newValue) {
        try {
          const payload = JSON.parse(event.newValue);
          if (payload.type === 'logout' || payload.type === 'password_changed') {
            isRedirectingRef.current = true;
            window.location.replace('/login?reason=logged_out');
          } else if (
            payload.type === 'login' &&
            (payload.userId !== userId || payload.role !== userRole)
          ) {
            isRedirectingRef.current = true;
            window.location.replace(payload.role === 'CLIENT_USER' ? '/portal' : '/');
          }
        } catch {
          // ignore malformed event
        }
      }
    };

    const heartbeat = window.setInterval(() => {
      const currentNow = Date.now();
      const gap = currentNow - lastTickRef.current;
      lastTickRef.current = currentNow;

      // Detect system sleep/lock jump or idle timeout
      if (currentNow - lastActivityRef.current >= IDLE_TIMEOUT_MS) {
        void triggerLogoutRedirect('idle_timeout');
      } else if (gap >= SLEEP_GAP_THRESHOLD_MS) {
        void verifyWithServer(true);
      }
    }, HEARTBEAT_INTERVAL_MS);

    const activityEvents: (keyof WindowEventMap)[] = [
      'mousedown',
      'keydown',
      'touchstart',
      'scroll',
    ];
    for (const evt of activityEvents) {
      window.addEventListener(evt, recordActivity, { passive: true });
    }
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    window.addEventListener('focus', handleVisibilityOrFocus);
    window.addEventListener('pageshow', handlePageShow);
    window.addEventListener('storage', handleStorage);

    return () => {
      window.clearInterval(heartbeat);
      for (const evt of activityEvents) {
        window.removeEventListener(evt, recordActivity);
      }
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      window.removeEventListener('pageshow', handlePageShow);
      window.removeEventListener('storage', handleStorage);
    };
  }, [userId, userRole]);

  return null;
}
