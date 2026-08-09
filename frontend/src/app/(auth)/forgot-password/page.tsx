'use client';

import { useState, useRef } from 'react';
import Link from 'next/link';

export default function ForgotPasswordPage() {
  const emailRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<'idle' | 'loading' | 'done'>('idle');
  const [error, setError] = useState('');
  const [devLink, setDevLink] = useState<string | null>(null);
  const [devNote, setDevNote] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const email = emailRef.current?.value.trim() ?? '';
    if (!email) { setError('Email is required'); return; }

    setError('');
    setStatus('loading');

    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api/v1'}/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
        credentials: 'include',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error ?? 'Something went wrong');

      // Dev-mode shortcut: surface reset link directly (no mailer configured)
      if (data?.data?._devResetLink) {
        setDevLink(data.data._devResetLink);
        setDevNote(data.data._devNote ?? null);
      }
      setStatus('done');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Request failed');
      setStatus('idle');
    }
  }

  return (
    <div className="min-h-screen bg-ink font-body flex items-center justify-center p-6">
      <div className="w-full max-w-sm">
        {/* Ticket card */}
        <div className="relative flex shadow-2xl">
          {/* Stub */}
          <div className="w-10 flex-shrink-0 bg-violet flex flex-col items-center justify-between py-6 px-1">
            <span
              className="font-display font-black text-ink text-[9px] tracking-[0.2em] uppercase"
              style={{ writingMode: 'vertical-lr', transform: 'rotate(180deg)' }}
            >
              RESET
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

          {/* Perforated edge */}
          <div className="relative w-0">
            <div className="absolute -top-2.5 -left-2.5 w-5 h-5 rounded-full bg-ink z-10" />
            <div className="absolute -bottom-2.5 -left-2.5 w-5 h-5 rounded-full bg-ink z-10" />
            <div className="h-full w-px border-l-2 border-dashed border-ink/20" />
          </div>

          {/* Main form */}
          <div className="flex-1 bg-paper px-7 py-8">
            <div className="mb-6">
              <h1 className="font-display text-xl font-bold text-ink mb-1">Forgot password?</h1>
              <p className="text-text-muted text-sm">
                Enter your email and we&apos;ll send a reset link.
              </p>
            </div>

            {status === 'done' ? (
              <div className="space-y-4">
                <div className="border-l-2 border-emerald bg-emerald/5 px-3 py-2 text-xs text-emerald font-medium">
                  If an account exists, a reset link has been sent.
                </div>
                {devLink && (
                  <div className="bg-violet/10 border border-violet/30 px-3 py-3 space-y-2">
                    <p className="text-[10px] font-mono text-violet uppercase tracking-wider">Demo Mode</p>
                    {devNote && <p className="text-xs text-ink/70">{devNote}</p>}
                    <a
                      href={devLink}
                      className="block text-xs font-mono text-ink/60 break-all hover:text-emerald transition-colors underline"
                    >
                      {devLink}
                    </a>
                  </div>
                )}
                <Link href="/login" className="block text-center text-xs text-emerald font-medium hover:underline">
                  Back to sign in
                </Link>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                <div className="space-y-1.5">
                  <label htmlFor="forgot-email" className="block text-xs font-medium text-ink/70 tracking-wide uppercase">
                    Email
                  </label>
                  <input
                    id="forgot-email"
                    ref={emailRef}
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    className="w-full border border-ink/15 bg-white px-3 py-2.5 text-sm text-ink placeholder:text-ink/30 focus:outline-none focus:border-emerald focus:ring-1 focus:ring-emerald transition-colors font-body"
                  />
                </div>

                {error && (
                  <div className="border-l-2 border-crimson bg-crimson/5 px-3 py-2 text-xs text-crimson font-medium">
                    {error}
                  </div>
                )}

                <button
                  id="forgot-password-submit"
                  type="submit"
                  disabled={status === 'loading'}
                  className="relative w-full bg-ink text-paper font-medium py-3 text-sm hover:bg-ink/90 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  <span className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-paper" />
                  {status === 'loading' ? 'Sending…' : 'Send Reset Link'}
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
