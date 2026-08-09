'use client';

import { useState, useRef } from 'react';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';

export default function RegisterPage() {
  const { register, isLoading, error } = useAuth();
  const [fieldError, setFieldError] = useState<string | null>(null);
  const firstNameRef = useRef<HTMLInputElement>(null);
  const lastNameRef  = useRef<HTMLInputElement>(null);
  const emailRef     = useRef<HTMLInputElement>(null);
  const passwordRef  = useRef<HTMLInputElement>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFieldError(null);
    const firstName = firstNameRef.current?.value.trim() ?? '';
    const lastName  = lastNameRef.current?.value.trim() ?? '';
    const email     = emailRef.current?.value.trim() ?? '';
    const password  = passwordRef.current?.value ?? '';

    if (!firstName || !lastName || !email || !password) {
      setFieldError('All fields are required');
      return;
    }
    if (password.length < 8) {
      setFieldError('Password must be at least 8 characters');
      return;
    }
    try {
      await register(firstName, lastName, email, password);
    } catch {
      // error already set in store
    }
  }

  const displayError = fieldError ?? error;

  return (
    <div className="min-h-screen bg-ink font-body flex">
      {/* ── Left panel ──────────────────────────────────────────────── */}
      <div className="hidden lg:flex w-[45%] flex-col justify-between p-14 relative overflow-hidden bg-[#0d1014]">
        {/* Floating ticket stubs — decorative */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          {[
            { top: '8%',  left: '5%',  rotate: '8deg',   color: '#1F6F6322', h: '110px' },
            { top: '35%', left: '60%', rotate: '-10deg',  color: '#E8A23D22', h: '90px' },
            { top: '62%', left: '15%', rotate: '5deg',    color: '#C1443B1A', h: '95px' },
            { top: '80%', left: '55%', rotate: '-6deg',   color: '#1F6F6318', h: '75px' },
          ].map((s, i) => (
            <div
              key={i}
              className="absolute w-48 border flex flex-col justify-between p-3"
              style={{ top: s.top, left: s.left, height: s.h, rotate: s.rotate, borderColor: s.color }}
            >
              <div className="w-10 h-0.5 bg-paper/10 rounded-full" />
              <div className="flex gap-2">
                <div className="w-4 h-4 border border-paper/10 rounded-full" />
                <div className="flex-1 h-0.5 bg-paper/10 rounded-full self-center" />
              </div>
            </div>
          ))}
        </div>

        <div className="relative z-10 flex items-center gap-2">
          <TicketLogoMark />
          <span className="font-display font-semibold text-paper/70 text-sm">RMS</span>
        </div>

        <div className="relative z-10">
          <p className="font-mono text-xs text-paper/30 tracking-[0.2em] mb-4 uppercase">
            New Account
          </p>
          <h2 className="font-display text-3xl font-bold text-paper leading-tight mb-4">
            Your rental
            <br />
            journey
            <br />
            <span className="text-emerald">starts here.</span>
          </h2>
          <p className="text-paper/35 text-sm leading-relaxed max-w-xs">
            Browse our catalog, select rental periods, pay securely and track
            everything from your portal dashboard.
          </p>
        </div>

        <p className="relative z-10 font-mono text-[11px] text-paper/20 tracking-widest uppercase">
          RMS PLATFORM &nbsp;/&nbsp; ENTERPRISE EDITION
        </p>
      </div>

      {/* ── Right: ticket card ───────────────────────────────────────── */}
      <div className="flex-1 flex items-center justify-center p-6 lg:p-12">
        <div className="w-full max-w-sm">
          <div className="flex items-center gap-2 mb-8 lg:hidden">
            <TicketLogoMark />
            <span className="font-display font-semibold text-paper text-sm">RMS</span>
          </div>

          {/* Ticket card — emerald stub variant for register */}
          <div className="relative flex shadow-2xl">
            {/* Stub */}
            <div className="w-10 flex-shrink-0 bg-emerald flex flex-col items-center justify-between py-6 px-1">
              <span
                className="font-display font-black text-paper text-[9px] tracking-[0.2em] uppercase"
                style={{ writingMode: 'vertical-lr', transform: 'rotate(180deg)' }}
              >
                JOIN
              </span>
              <div className="flex flex-col gap-1.5 my-2">
                {Array.from({ length: 14 }).map((_, i) => (
                  <div key={i} className="w-1 h-1 rounded-full bg-paper/20" />
                ))}
              </div>
              <span className="font-mono text-paper/40 text-[9px]" style={{ writingMode: 'vertical-lr' }}>
                NEW
              </span>
            </div>

            {/* Perforated edge */}
            <div className="relative w-0">
              <div className="absolute -top-2.5 -left-2.5 w-5 h-5 rounded-full bg-ink z-10" />
              <div className="absolute -bottom-2.5 -left-2.5 w-5 h-5 rounded-full bg-ink z-10" />
              <div className="h-full w-px border-l-2 border-dashed border-ink/20" />
            </div>

            {/* Form */}
            <div className="flex-1 bg-paper px-7 py-8">
              <div className="mb-6">
                <h1 className="font-display text-xl font-bold text-ink mb-1">
                  Create account
                </h1>
                <p className="text-text-muted text-sm">Portal access — free to join</p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label htmlFor="reg-first" className="block text-xs font-medium text-ink/70 tracking-wide uppercase">
                      First Name
                    </label>
                    <input
                      id="reg-first"
                      ref={firstNameRef}
                      type="text"
                      autoComplete="given-name"
                      placeholder="Priya"
                      className="w-full border border-ink/15 bg-white px-3 py-2.5 text-sm text-ink placeholder:text-ink/30 focus:outline-none focus:border-emerald focus:ring-1 focus:ring-emerald transition-colors"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="reg-last" className="block text-xs font-medium text-ink/70 tracking-wide uppercase">
                      Last Name
                    </label>
                    <input
                      id="reg-last"
                      ref={lastNameRef}
                      type="text"
                      autoComplete="family-name"
                      placeholder="Sharma"
                      className="w-full border border-ink/15 bg-white px-3 py-2.5 text-sm text-ink placeholder:text-ink/30 focus:outline-none focus:border-emerald focus:ring-1 focus:ring-emerald transition-colors"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="reg-email" className="block text-xs font-medium text-ink/70 tracking-wide uppercase">
                    Email
                  </label>
                  <input
                    id="reg-email"
                    ref={emailRef}
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    className="w-full border border-ink/15 bg-white px-3 py-2.5 text-sm text-ink placeholder:text-ink/30 focus:outline-none focus:border-emerald focus:ring-1 focus:ring-emerald transition-colors"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="reg-password" className="block text-xs font-medium text-ink/70 tracking-wide uppercase">
                    Password
                  </label>
                  <input
                    id="reg-password"
                    ref={passwordRef}
                    type="password"
                    autoComplete="new-password"
                    placeholder="Min. 8 chars, 1 uppercase, 1 number"
                    className="w-full border border-ink/15 bg-white px-3 py-2.5 text-sm text-ink placeholder:text-ink/30 focus:outline-none focus:border-emerald focus:ring-1 focus:ring-emerald transition-colors"
                  />
                </div>

                {displayError && (
                  <div role="alert" className="border-l-2 border-crimson bg-crimson/5 px-3 py-2 text-xs text-crimson font-medium">
                    {displayError}
                  </div>
                )}

                <button
                  id="register-submit-btn"
                  type="submit"
                  disabled={isLoading}
                  className="relative w-full bg-emerald text-paper font-medium py-3 text-sm hover:bg-emerald/90 transition-colors disabled:opacity-60 disabled:cursor-not-allowed mt-1"
                >
                  <span className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-paper" />
                  {isLoading ? 'Creating account…' : 'Create Account'}
                </button>

                <p className="text-center text-xs text-text-muted pt-1">
                  Already have an account?{' '}
                  <Link href="/login" className="text-emerald font-medium hover:underline">
                    Sign in
                  </Link>
                </p>
              </form>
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
      <div className="w-6 h-8 bg-violet flex items-center justify-center">
        <span
          className="font-display font-black text-ink text-[8px] tracking-wider"
          style={{ writingMode: 'vertical-lr', transform: 'rotate(180deg)' }}
        >
          R
        </span>
      </div>
      <div className="h-8 border-l-2 border-dashed border-paper/20 mx-0.5" />
      <div className="w-3 h-8 bg-paper/10" />
    </div>
  );
}
