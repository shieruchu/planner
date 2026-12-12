import { useCallback, useState } from 'react';
import {
  MOCK_ACCOUNT,
  MockAuthError,
  authenticateMock,
  clearMockSession,
  loadMockSession,
  saveMockSession,
} from '../lib/mockAuth';
import type { MockUser } from '../lib/mockAuth';

const SIGN_IN_DELAY_MS = 450;

export interface MockAuthApi {
  user: MockUser | null;
  signIn(email: string, password: string): Promise<void>;
  signOut(): void;
}

export function useMockAuth(): MockAuthApi {
  const [user, setUser] = useState<MockUser | null>(() => loadMockSession());

  const signIn = useCallback(async (email: string, password: string) => {
    // Имитация запроса: экран успевает показать «Signing in…», сети нет.
    await new Promise((resolve) => setTimeout(resolve, SIGN_IN_DELAY_MS));
    authenticateMock(email, password);
    if (!saveMockSession()) {
      throw new MockAuthError('storage', 'Could not save the demo session.');
    }
    setUser({ email: MOCK_ACCOUNT.email });
  }, []);

  const signOut = useCallback(() => {
    clearMockSession();
    setUser(null);
  }, []);

  return { user, signIn, signOut };
}
