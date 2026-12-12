import { useCallback, useEffect, useState } from 'react';
import { appBaseUrl, isCloudConfigured, supabase } from '../lib/supabase';

export interface AuthUser {
  id: string;
  email: string;
}

export type AuthStatus = 'loading' | 'guest' | 'signedIn';

export interface AuthApi {
  configured: boolean;
  status: AuthStatus;
  user: AuthUser | null;
  error: string | null;
  signInWithGoogle(): Promise<void>;
  signInWithEmail(email: string, password: string): Promise<void>;
  signOut(): Promise<void>;
}

const toUser = (session: { user: { id: string; email?: string | null } } | null): AuthUser | null =>
  session ? { id: session.user.id, email: session.user.email ?? 'Google account' } : null;

function cleanAuthParams(): void {
  if (!window.location.search) return;
  window.history.replaceState({}, '', `${window.location.pathname}${window.location.hash}`);
}

/**
 * Real Supabase session, guest-first. Without env the app stays a local
 * planner and the sign-in entry point is hidden.
 */
export function useAuth(): AuthApi {
  const [status, setStatus] = useState<AuthStatus>(() =>
    isCloudConfigured ? 'loading' : 'guest',
  );
  const [user, setUser] = useState<AuthUser | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    try {
      window.localStorage.removeItem('planner:mock-session:v1');
    } catch {
      // localStorage may be unavailable; the guest planner still works.
    }
    if (!supabase) return;
    const client = supabase;
    let alive = true;

    const params = new URLSearchParams(window.location.search);
    const oauthError = params.get('error_description') ?? params.get('error');
    if (oauthError) {
      setError('Google sign-in was cancelled or failed. Please try again.');
    }

    client.auth.getSession().then(({ data }) => {
      if (!alive) return;
      setUser(toUser(data.session));
      setStatus(data.session ? 'signedIn' : 'guest');
      cleanAuthParams();
    });

    const { data: listener } = client.auth.onAuthStateChange((event, session) => {
      if (!alive) return;
      if (event === 'SIGNED_OUT') {
        setUser(null);
        setStatus('guest');
      } else if (session) {
        setUser(toUser(session));
        setStatus('signedIn');
        setError(null);
      }
      cleanAuthParams();
    });

    return () => {
      alive = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const signInWithGoogle = useCallback(async () => {
    if (!supabase) {
      setError('Cloud sync is not configured on this build.');
      return;
    }
    setError(null);
    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: appBaseUrl(),
        queryParams: { prompt: 'select_account' },
      },
    });
    if (oauthError) setError('Google sign-in could not start. Please try again.');
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    if (!supabase) throw new Error('Cloud sync is not configured on this build.');
    setError(null);
    const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
    if (signInError) {
      setError('Email or password is incorrect.');
      throw new Error(signInError.message);
    }
  }, []);

  const signOut = useCallback(async () => {
    if (!supabase) return;
    const { error: signOutError } = await supabase.auth.signOut();
    if (signOutError) {
      setError('Sign out needs a connection. Try again.');
      throw new Error(signOutError.message);
    }
    setUser(null);
    setStatus('guest');
  }, []);

  return {
    configured: isCloudConfigured,
    status,
    user,
    error,
    signInWithGoogle,
    signInWithEmail,
    signOut,
  };
}
