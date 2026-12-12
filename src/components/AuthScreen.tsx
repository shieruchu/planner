import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { AlertCircle, ChevronLeft, Eye, EyeOff, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface AuthScreenProps {
  configured: boolean;
  error: string | null;
  onClose(): void;
  onGoogle(): void;
  onEmail(email: string, password: string): Promise<void>;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function AuthScreen({ configured, error, onClose, onGoogle, onEmail }: AuthScreenProps) {
  const [mode, setMode] = useState<'choice' | 'email'>('choice');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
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

  const openEmail = () => {
    setMode('email');
    setLocalError(null);
    requestAnimationFrame(() => emailRef.current?.focus());
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    const trimmed = email.trim();
    if (!EMAIL_PATTERN.test(trimmed)) {
      setLocalError('Enter a valid email address.');
      emailRef.current?.focus();
      return;
    }
    if (!password) {
      setLocalError('Enter your password.');
      passwordRef.current?.focus();
      return;
    }
    setLocalError(null);
    setSubmitting(true);
    try {
      await onEmail(trimmed, password);
    } catch {
      setLocalError('Email or password is incorrect.');
      setPassword('');
      setSubmitting(false);
      requestAnimationFrame(() => passwordRef.current?.focus());
    }
  };

  const shownError = localError ?? error;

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
            Sign in to keep your plans on every device.
          </p>
        </div>

        <Card className="w-full gap-0 rounded-[24px] border-border bg-card px-4 py-4 shadow-none sm:max-w-[440px] sm:self-center">
          {configured ? (
            <>
              <Button
                type="button"
                onClick={onGoogle}
                disabled={submitting}
                className="h-11 w-full rounded-full bg-primary text-sm font-semibold text-primary-foreground shadow-none hover:bg-[#7E414B]"
              >
                <span
                  aria-hidden="true"
                  className="grid h-6 w-6 place-items-center rounded-full bg-primary-foreground/15 text-[13px] font-bold"
                >
                  G
                </span>
                Continue with Google
              </Button>

              {mode === 'choice' ? (
                <button
                  type="button"
                  onClick={openEmail}
                  disabled={submitting}
                  className="mt-3 h-11 w-full rounded-full text-xs font-semibold text-muted-foreground underline decoration-border underline-offset-4 hover:text-foreground disabled:opacity-50"
                >
                  Use a reviewer demo account
                </button>
              ) : (
                <form
                  noValidate
                  onSubmit={handleSubmit}
                  className="mt-3 flex flex-col gap-3"
                  aria-busy={submitting}
                >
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
                      autoComplete="email"
                      inputMode="email"
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      disabled={submitting}
                      placeholder="demo@example.com"
                      onChange={(event) => {
                        setEmail(event.target.value);
                        if (localError) setLocalError(null);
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
                        disabled={submitting}
                        placeholder="Your password"
                        onChange={(event) => {
                          setPassword(event.target.value);
                          if (localError) setLocalError(null);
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

                  <Button
                    type="submit"
                    disabled={submitting}
                    className="h-11 w-full rounded-full bg-primary text-sm font-semibold text-primary-foreground shadow-none hover:bg-[#7E414B]"
                  >
                    {submitting ? 'Signing in…' : 'Sign in'}
                  </Button>

                  <button
                    type="button"
                    onClick={() => {
                      setMode('choice');
                      setLocalError(null);
                      setPassword('');
                    }}
                    disabled={submitting}
                    className="h-11 rounded-full text-xs font-semibold text-muted-foreground underline decoration-border underline-offset-4 hover:text-foreground disabled:opacity-50"
                  >
                    Back to Google sign-in
                  </button>
                </form>
              )}
            </>
          ) : (
            <p className="text-[13px] leading-relaxed text-muted-foreground">
              Cloud sync is not configured on this build. Your planner still works locally on
              this device.
            </p>
          )}

          {shownError && (
            <p
              id="auth-error"
              role="alert"
              className="mt-3 flex items-start gap-1.5 rounded-[12px] bg-[#FADEE6] px-2.5 py-2 text-[13px] leading-snug text-destructive"
            >
              <AlertCircle size={16} strokeWidth={1.6} className="mt-0.5 shrink-0" />
              <span>{shownError}</span>
            </p>
          )}
        </Card>

        <p className="px-1 text-[11px] leading-relaxed text-muted-foreground">
          Google creates the account. Demo access is for reviewers and uses synthetic data.
        </p>
      </div>
    </section>
  );
}
