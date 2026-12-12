// Временный mock входа: фиктивный аккаунт и локальная сессия.
// Это не аутентификация и не защита данных — см. PLAN-2026-11-20-auth.md.

export const MOCK_SESSION_KEY = 'planner:mock-session:v1';

export const MOCK_ACCOUNT = {
  email: 'anna@example.com',
  password: 'littleplans',
} as const;

export interface MockUser {
  email: string;
}

interface MockSession {
  version: 1;
  email: string;
  signedInAt: string;
}

export type MockAuthErrorCode = 'invalid' | 'storage';

export class MockAuthError extends Error {
  readonly code: MockAuthErrorCode;

  constructor(code: MockAuthErrorCode, message: string) {
    super(message);
    this.name = 'MockAuthError';
    this.code = code;
  }
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const parseSession = (raw: string | null): MockSession | null => {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (
      !isRecord(parsed) ||
      parsed.version !== 1 ||
      parsed.email !== MOCK_ACCOUNT.email ||
      typeof parsed.signedInAt !== 'string' ||
      Number.isNaN(Date.parse(parsed.signedInAt))
    ) {
      return null;
    }
    return {
      version: 1,
      email: parsed.email,
      signedInAt: parsed.signedInAt,
    };
  } catch {
    return null;
  }
};

export function loadMockSession(): MockUser | null {
  try {
    const raw = window.localStorage.getItem(MOCK_SESSION_KEY);
    if (!raw) return null;
    const session = parseSession(raw);
    if (!session) {
      window.localStorage.removeItem(MOCK_SESSION_KEY);
      console.warn('Planner: invalid mock session removed.');
      return null;
    }
    return { email: session.email };
  } catch (error) {
    console.warn('Planner: cannot read mock session.', error);
    return null;
  }
}

export function saveMockSession(): boolean {
  const session: MockSession = {
    version: 1,
    email: MOCK_ACCOUNT.email,
    signedInAt: new Date().toISOString(),
  };
  try {
    window.localStorage.setItem(MOCK_SESSION_KEY, JSON.stringify(session));
    return true;
  } catch (error) {
    console.warn('Planner: cannot save mock session.', error);
    return false;
  }
}

export function clearMockSession(): void {
  try {
    window.localStorage.removeItem(MOCK_SESSION_KEY);
  } catch (error) {
    console.warn('Planner: cannot clear mock session.', error);
  }
}

export function authenticateMock(email: string, password: string): void {
  const normalizedEmail = email.trim().toLowerCase();
  if (normalizedEmail !== MOCK_ACCOUNT.email || password !== MOCK_ACCOUNT.password) {
    throw new MockAuthError('invalid', 'Email or password is incorrect.');
  }
}
