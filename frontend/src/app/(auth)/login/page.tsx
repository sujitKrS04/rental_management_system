'use client';

import { useState, useRef } from 'react';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';

export default function LoginPage() {
  const { login, isLoading, error } = useAuth();
  const [fieldError, setFieldError] = useState<string | null>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFieldError(null);
    const email = emailRef.current?.value.trim() ?? '';
    const password = passwordRef.current?.value ?? '';

    if (!email || !password) {
      setFieldError('Both fields are required');
      return;
    }
    try {
      await login(email, password);
    } catch {
      // error is already set in the store
    }
  }

  const displayError = fieldError ?? error;

  return (
    <div className="min-h-screen bg-ink font-body flex">
      {/* ── Left panel ──────────────────────────────────────────────── */}
      <div className="hidden lg:flex w-[45%] flex-col justify-between p-14 relative overflow-hidden bg-[#0d1014]">
        {/* Ambient product stubs — decorative */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          {[
            { top: '12%', left: '-8%', rotate: '-12deg', h: '120px', color: '#E8A23D22' },
            { top: '38%', left: '55%', rotate: '6deg',  h: '90px',  color: '#1F6F6322' },
            { top: '65%', left: '10%', rotate: '-4deg', h: '100px', color: '#C1443B22' },
            { top: '78%', left: '60%', rotate: '15deg', h: '80px',  color: '#E8A23D18' },
          ].map((s, i) => (
            <div
              key={i}
              className="absolute w-52 border flex flex-col justify-between p-3 rounded-none"
              style={{
                top: s.top, left: s.left,
                height: s.h,
                rotate: s.rotate,
                borderColor: s.color,
                opacity: 0.7,
              }}
            >
              <div className="flex justify-between items-start">
                <div className="w-12 h-1 rounded-full bg-paper/10" />
                <div className="w-6 h-6 border border-paper/10 rounded-full" />
              </div>
              <div className="w-20 h-1 rounded-full bg-paper/10" />
            </div>
          ))}
        </div>

        {/* Logo */}
        <div className="relative z-10 flex items-center gap-2">
          <TicketLogoMark />
          <span className="font-display font-semibold text-paper/70 text-sm">RMS</span>
        </div>

        {/* Brand copy */}
        <div className="relative z-10">
          <p className="font-mono text-xs text-paper/30 tracking-[0.2em] mb-4 uppercase">
            Rental Management System
          </p>
          <h2 className="font-display text-3xl font-bold text-paper leading-tight mb-4">
            Every order.
            <br />
            Every deposit.
            <br />
            <span className="text-violet">Accounted for.</span>
          </h2>
          <p className="text-paper/35 text-sm leading-relaxed max-w-xs">
            From quotation to return settlement — the complete rental workflow in
            one precisely designed system.
          </p>
        </div>

        {/* Bottom footnote */}
        <p className="relative z-10 font-mono text-[11px] text-paper/20 tracking-widest uppercase">
          RMS PLATFORM &nbsp;/&nbsp; ENTERPRISE EDITION
        </p>
      </div>

      {/* ── Right: ticket card ───────────────────────────────────────── */}
      <div className="flex-1 flex items-center justify-center p-6 lg:p-12">
        <div className="w-full max-w-sm">
          {/* Mobile logo */}
          <div className="flex items-center gap-2 mb-8 lg:hidden">
            <TicketLogoMark />
            <span className="font-display font-semibold text-paper text-sm">RMS</span>
          </div>

          {/* Ticket card */}
          <div className="relative flex shadow-2xl">
            {/* Stub */}
            <div className="w-10 flex-shrink-0 bg-violet flex flex-col items-center justify-between py-6 px-1">
              <span
                className="font-display font-black text-ink text-[9px] tracking-[0.2em] uppercase"
                style={{ writingMode: 'vertical-lr', transform: 'rotate(180deg)' }}
              >
                SIGN IN
              </span>
              {/* Perforation dots */}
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
              {/* Top notch */}
              <div className="absolute -top-2.5 -left-2.5 w-5 h-5 rounded-full bg-ink z-10" />
              {/* Bottom notch */}
              <div className="absolute -bottom-2.5 -left-2.5 w-5 h-5 rounded-full bg-ink z-10" />
              {/* Dashed separator line */}
              <div className="h-full w-px border-l-2 border-dashed border-ink/20" />
            </div>

            {/* Main form area */}
            <div className="flex-1 bg-paper px-7 py-8">
              <div className="mb-7">
                <h1 className="font-display text-xl font-bold text-ink mb-1">
                  Welcome back
                </h1>
                <p className="text-text-muted text-sm">Sign in to your account to continue</p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                <div className="space-y-1.5">
                  <label htmlFor="login-email" className="block text-xs font-medium text-ink/70 tracking-wide uppercase">
                    Email
                  </label>
                  <input
                    id="login-email"
                    ref={emailRef}
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    className="w-full border border-ink/15 bg-white px-3 py-2.5 text-sm text-ink placeholder:text-ink/30 focus:outline-none focus:border-emerald focus:ring-1 focus:ring-emerald transition-colors font-body"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="login-password" className="block text-xs font-medium text-ink/70 tracking-wide uppercase">
                    Password
                  </label>
                  <input
                    id="login-password"
                    ref={passwordRef}
                    type="password"
                    autoComplete="current-password"
                    placeholder="••••••••"
                    className="w-full border border-ink/15 bg-white px-3 py-2.5 text-sm text-ink placeholder:text-ink/30 focus:outline-none focus:border-emerald focus:ring-1 focus:ring-emerald transition-colors font-body"
                  />
                </div>

                <div className="flex justify-end">
                  <Link href="/forgot-password" className="text-xs text-text-muted hover:text-ink transition-colors">
                    Forgot password?
                  </Link>
                </div>

                {displayError && (
                  <div
                    role="alert"
                    className="border-l-2 border-crimson bg-crimson/5 px-3 py-2 text-xs text-crimson font-medium"
                  >
                    {displayError}
                  </div>
                )}

                <button
                  id="login-submit-btn"
                  type="submit"
                  disabled={isLoading}
                  className="relative w-full bg-ink text-paper font-medium py-3 text-sm hover:bg-ink/90 transition-colors disabled:opacity-60 disabled:cursor-not-allowed mt-2"
                >
                  {/* Left notch on CTA button */}
                  <span className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-paper" />
                  {isLoading ? 'Signing in…' : 'Sign In'}
                </button>
              </form>

              <div className="mt-6 pt-5 border-t border-ink/8">
                <p className="text-center text-xs text-text-muted">
                  New to RMS?{' '}
                  <Link href="/register" className="text-emerald font-medium hover:underline">
                    Create an account
                  </Link>
                </p>
              </div>

              {/* Demo credentials strip */}
              <div className="mt-4 bg-ink/5 px-3 py-2.5 space-y-1">
                <p className="font-mono text-[10px] text-ink/40 tracking-wide uppercase mb-1.5">Demo credentials</p>
                <p className="font-mono text-[10px] text-ink/60">Admin: admin@rms.dev / Admin@1234</p>
                <p className="font-mono text-[10px] text-ink/60">Portal: priya.sharma@portal.dev / Portal@1234</p>
              </div>
            </div>
          </div>

          <p className="text-center text-paper/20 text-xs mt-6 font-mono tracking-wider">
            RENTAL MANAGEMENT SYSTEM &nbsp;·&nbsp; 2026
          </p>
        </div>
      </div>
    </div>
  );
}

function TicketLogoMark() {
  return (
    <div className="flex items-center">
      <div className="w-6 h-8 bg-violet flex items-center justify-center rounded-none">
        <span
          className="font-display font-black text-ink text-[8px] tracking-wider"
          style={{ writingMode: 'vertical-lr', transform: 'rotate(180deg)' }}
        >
          R
        </span>
      </div>
      <div className="h-8 border-l-2 border-dashed border-paper/20 mx-0.5" />
      <div className="w-3 h-8 bg-paper/10 rounded-none" />
    </div>
  );
}
