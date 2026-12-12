import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { AlertCircle, ChevronLeft, Eye, EyeOff, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { MOCK_ACCOUNT, MockAuthError } from '@/lib/mockAuth';

interface AuthScreenProps {
  onClose(): void;
  onSignIn(email: string, password: string): Promise<void>;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function AuthScreen({ onClose, onSignIn }: AuthScreenProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !submitting) onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose, submitting]);

  const focusPassword = () => requestAnimationFrame(() => passwordRef.current?.focus());
  const focusEmail = () => requestAnimationFrame(() => emailRef.current?.focus());

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setError('Enter your email.');
      focusEmail();
      return;
    }
    if (!EMAIL_PATTERN.test(trimmedEmail)) {
      setError('Enter a valid email address.');
      focusEmail();
      return;
    }
    if (!password) {
      setError('Enter your password.');
      focusPassword();
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      await onSignIn(trimmedEmail, password);
      onClose();
    } catch (err) {
      const storageError = err instanceof MockAuthError && err.code === 'storage';
      setError(
        storageError
          ? 'Could not save the demo session. Check that browser storage is available.'
          : 'Email or password is incorrect. Use the demo access above.',
      );
      if (!storageError) setPassword('');
      setSubmitting(false);
      focusPassword();
    }
  };

  return (
    <section
      className="day-screen"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-title"
    >
      <div className="day-screen__inner">
        <header className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Back to planner"
            onClick={onClose}
            disabled={submitting}
            className="h-11 w-11 shrink-0 rounded-full border-border bg-card shadow-none"
          >
            <ChevronLeft size={20} strokeWidth={1.8} />
          </Button>
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-[16px] bg-accent text-primary">
            <Sparkles size={20} strokeWidth={1.6} />
          </div>
          <p className="eyebrow min-w-0">The Planner Book</p>
        </header>

        <div className="px-0.5 pt-1">
          <h1
            id="auth-title"
            className="font-display text-2xl font-medium leading-tight tracking-[-0.01em]"
          >
            Welcome back
          </h1>
          <p className="mt-1 text-xs text-muted-foreground">
            Sign in to try the demo account.
          </p>
        </div>

        <Card className="w-full gap-0 rounded-[24px] border-border bg-card px-4 py-4 shadow-none sm:max-w-[440px] sm:self-center">
          <div className="rounded-[16px] border border-dashed border-border bg-muted/40 px-3 py-2.5 text-[11px] leading-relaxed">
            <p className="eyebrow mb-1">Demo access</p>
            <p className="select-all font-semibold text-foreground">{MOCK_ACCOUNT.email}</p>
            <p className="select-all text-muted-foreground">{MOCK_ACCOUNT.password}</p>
            <p className="mt-1.5 text-muted-foreground">
              Mock only — no real account, no email, no data protection.
            </p>
          </div>

          <form noValidate onSubmit={handleSubmit} className="mt-3 flex flex-col gap-3" aria-busy={submitting}>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="auth-email" className="eyebrow">
                Email
              </Label>
              <Input
                ref={emailRef}
                id="auth-email"
                name="email"
                type="email"
                value={email}
                autoFocus
                autoComplete="email"
                inputMode="email"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                enterKeyHint="next"
                disabled={submitting}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? 'auth-error' : undefined}
                placeholder="you@example.com"
                onChange={(event) => {
                  setEmail(event.target.value);
                  if (error) setError(null);
                }}
                className="field-control h-11 border-border bg-card text-base"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="auth-password" className="eyebrow">
                Password
              </Label>
              <div className="relative">
                <Input
                  ref={passwordRef}
                  id="auth-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  autoComplete="current-password"
                  enterKeyHint="go"
                  disabled={submitting}
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? 'auth-error' : undefined}
                  placeholder="Your password"
                  onChange={(event) => {
                    setPassword(event.target.value);
                    if (error) setError(null);
                  }}
                  className="field-control h-11 border-border bg-card pr-12 text-base"
                />
                <button
                  type="button"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                  disabled={submitting}
                  onClick={() => setShowPassword((visible) => !visible)}
                  className="absolute right-0 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full text-muted-foreground hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none"
                >
                  {showPassword ? (
                    <EyeOff size={18} strokeWidth={1.6} />
                  ) : (
                    <Eye size={18} strokeWidth={1.6} />
                  )}
                </button>
              </div>
            </div>

            {error && (
              <p
                id="auth-error"
                role="alert"
                className="flex items-start gap-1.5 rounded-[12px] bg-[#FADEE6] px-2.5 py-2 text-[13px] leading-snug text-destructive"
              >
                <AlertCircle size={16} strokeWidth={1.6} className="mt-0.5 shrink-0" />
                <span>{error}</span>
              </p>
            )}

            <Button
              type="submit"
              disabled={submitting}
              className="mt-1 h-11 w-full rounded-full bg-primary text-sm font-semibold text-primary-foreground shadow-none hover:bg-[#7E414B]"
            >
              {submitting ? 'Signing in…' : 'Sign in'}
            </Button>
          </form>
        </Card>

        <p className="px-1 text-[11px] leading-relaxed text-muted-foreground">
          Sign-up, password reset, Google and sync are not part of this mock.
        </p>
      </div>
    </section>
  );
}
