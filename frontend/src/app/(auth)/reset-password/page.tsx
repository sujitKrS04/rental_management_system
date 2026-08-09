'use client';

import { useState, useRef, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = searchParams.get('token') ?? '';
  const email = searchParams.get('email') ?? '';

  const passwordRef = useRef<HTMLInputElement>(null);
  const confirmRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<'idle' | 'loading' | 'done'>('idle');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!token || !email) setError('Invalid reset link — please request a new one.');
  }, [token, email]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const newPassword = passwordRef.current?.value ?? '';
    const confirm = confirmRef.current?.value ?? '';

    if (newPassword.length < 8) { setError('Password must be at least 8 characters'); return; }
    if (newPassword !== confirm) { setError('Passwords do not match'); return; }

    setError('');
    setStatus('loading');

    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api/v1'}/auth/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, email, newPassword }),
        credentials: 'include',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error ?? 'Reset failed');
      setStatus('done');
      setTimeout(() => router.push('/login'), 2500);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Reset failed');
      setStatus('idle');
    }
  }

  return (
    <div className="min-h-screen bg-ink font-body flex items-center justify-center p-6">
      <div className="w-full max-w-sm">
        <div className="relative flex shadow-2xl">
          {/* Stub */}
          <div className="w-10 flex-shrink-0 bg-emerald flex flex-col items-center justify-between py-6 px-1">
            <span
              className="font-display font-black text-ink text-[9px] tracking-[0.2em] uppercase"
              style={{ writingMode: 'vertical-lr', transform: 'rotate(180deg)' }}
            >
              NEW PW
            </span>
            <div className="flex flex-col gap-1.5 my-2">
              {Array.from({ length: 12 }).map((_, i) => (
                <div key={i} className="w-1 h-1 rounded-full bg-ink/20" />
              ))}
            </div>
            <span className="font-mono text-ink/40 text-[9px]" style={{ writingMode: 'vertical-lr' }}>
              2026
            </span>
          </div>

          <div className="relative w-0">
            <div className="absolute -top-2.5 -left-2.5 w-5 h-5 rounded-full bg-ink z-10" />
            <div className="absolute -bottom-2.5 -left-2.5 w-5 h-5 rounded-full bg-ink z-10" />
            <div className="h-full w-px border-l-2 border-dashed border-ink/20" />
          </div>

          <div className="flex-1 bg-paper px-7 py-8">
            <div className="mb-6">
              <h1 className="font-display text-xl font-bold text-ink mb-1">Set new password</h1>
              <p className="text-text-muted text-sm">
                Choose a strong password for <span className="font-medium text-ink">{email}</span>
              </p>
            </div>

            {status === 'done' ? (
              <div className="space-y-3">
                <div className="border-l-2 border-emerald bg-emerald/5 px-3 py-2 text-xs text-emerald font-medium">
                  Password updated! Redirecting to sign in…
                </div>
                <Link href="/login" className="block text-center text-xs text-text-muted hover:text-ink">
                  Go to sign in
                </Link>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                <div className="space-y-1.5">
                  <label htmlFor="reset-password" className="block text-xs font-medium text-ink/70 tracking-wide uppercase">
                    New Password
                  </label>
                  <input
                    id="reset-password"
                    ref={passwordRef}
                    type="password"
                    autoComplete="new-password"
                    placeholder="Min. 8 characters"
                    className="w-full border border-ink/15 bg-white px-3 py-2.5 text-sm text-ink placeholder:text-ink/30 focus:outline-none focus:border-emerald focus:ring-1 focus:ring-emerald transition-colors font-body"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="reset-confirm" className="block text-xs font-medium text-ink/70 tracking-wide uppercase">
                    Confirm Password
                  </label>
                  <input
                    id="reset-confirm"
                    ref={confirmRef}
                    type="password"
                    autoComplete="new-password"
                    placeholder="Repeat password"
                    className="w-full border border-ink/15 bg-white px-3 py-2.5 text-sm text-ink placeholder:text-ink/30 focus:outline-none focus:border-emerald focus:ring-1 focus:ring-emerald transition-colors font-body"
                  />
                </div>

                {error && (
                  <div className="border-l-2 border-crimson bg-crimson/5 px-3 py-2 text-xs text-crimson font-medium">
                    {error}
                  </div>
                )}

                <button
                  id="reset-password-submit"
                  type="submit"
                  disabled={status === 'loading' || !token || !email}
                  className="relative w-full bg-ink text-paper font-medium py-3 text-sm hover:bg-ink/90 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  <span className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-paper" />
                  {status === 'loading' ? 'Saving…' : 'Update Password'}
                </button>

                <div className="text-center">
                  <Link href="/login" className="text-xs text-text-muted hover:text-ink transition-colors">
                    Back to sign in
                  </Link>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense>
      <ResetPasswordForm />
    </Suspense>
  );
}
