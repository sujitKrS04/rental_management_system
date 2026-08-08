import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'RMS — Rental Management System',
  description:
    'Professional equipment rental management — pricelists, orders, pickups, returns and deposit settlement in one place.',
};

const PRODUCTS = [
  { name: 'DSLR Camera', tag: 'Photography', code: 'CAM-01' },
  { name: 'Aerial Drone', tag: 'Videography', code: 'DRN-02' },
  { name: '4K Projector', tag: 'Events', code: 'PRJ-01' },
  { name: 'PA Speaker', tag: 'Audio', code: 'SPK-01' },
  { name: 'LED Studio Light', tag: 'Lighting', code: 'LGT-01' },
  { name: 'Laptop (M3)', tag: 'Computing', code: 'LPT-01' },
];

export default function SplashPage() {
  return (
    <div className="min-h-screen bg-ink text-paper font-body overflow-hidden">
      {/* Top bar */}
      <header className="flex items-center justify-between px-8 py-5 border-b border-paper/10">
        <div className="flex items-center gap-3">
          {/* Ticket stub logo mark */}
          <div className="flex items-center gap-0">
            <div className="w-7 h-9 bg-amber rounded-sm flex items-center justify-center">
              <span className="font-display font-black text-ink text-[10px] tracking-wider [writing-mode:vertical-lr] rotate-180">RMS</span>
            </div>
            <div className="w-[2px] h-9 border-l-2 border-dashed border-ink/60" />
            <div className="w-7 h-9 bg-paper/10 rounded-sm" />
          </div>
          <span className="font-display font-semibold text-sm text-paper/80 tracking-wide">
            Rental Management System
          </span>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/login"
            className="text-sm text-paper/60 hover:text-paper transition-colors px-4 py-2"
          >
            Sign In
          </Link>
          <Link
            href="/register"
            className="text-sm font-medium bg-amber text-ink px-4 py-2 hover:bg-amber/90 transition-colors"
          >
            Get Started
          </Link>
        </div>
      </header>

      <main className="flex flex-col items-center justify-center min-h-[calc(100vh-73px)] px-6 py-16 relative">
        {/* Background product ticket grid — decorative */}
        <div className="absolute inset-0 overflow-hidden opacity-[0.04] pointer-events-none">
          <div className="absolute top-16 left-8 grid grid-cols-3 gap-4 rotate-[-8deg] scale-110">
            {[...PRODUCTS, ...PRODUCTS].map((p, i) => (
              <div
                key={i}
                className="w-32 h-44 border border-paper rounded-none flex flex-col justify-between p-3"
              >
                <span className="font-mono text-[9px] tracking-widest">{p.code}</span>
                <span className="font-display text-xs font-semibold">{p.name}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Hero content */}
        <div className="relative z-10 text-center max-w-2xl">
          {/* Ticket stub badge */}
          <div className="inline-flex items-center mb-8 border border-paper/20">
            <span className="bg-teal text-paper text-xs font-mono tracking-widest px-3 py-1">
              ODOO × ADAMAS 2026
            </span>
            <span className="border-l-2 border-dashed border-paper/30 mx-0" />
            <span className="text-paper/40 text-xs font-mono px-3 py-1">HACKATHON FINALIST</span>
          </div>

          <h1 className="font-display text-5xl md:text-6xl font-bold text-paper leading-[1.05] mb-6">
            Equipment rental,
            <br />
            <span className="text-amber">managed precisely.</span>
          </h1>

          <p className="text-paper/50 text-lg font-body mb-10 max-w-lg mx-auto leading-relaxed">
            Pricelists, security deposits, pickup schedules, late-fee rules and
            invoices — one system, two roles, zero guesswork.
          </p>

          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link
              href="/register"
              className="group relative inline-flex items-center gap-2 bg-amber text-ink font-medium px-8 py-3.5 text-sm hover:bg-amber/90 transition-colors"
            >
              {/* Ticket stub left edge */}
              <span className="absolute -left-2 top-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-ink" />
              Create Account
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
              </svg>
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 border border-paper/20 text-paper/70 hover:text-paper hover:border-paper/40 font-medium px-8 py-3.5 text-sm transition-colors"
            >
              Sign In
            </Link>
          </div>
        </div>

        {/* Stats row */}
        <div className="relative z-10 mt-20 grid grid-cols-3 gap-px border border-paper/10 max-w-lg w-full">
          {[
            { label: 'Products', value: '8+' },
            { label: 'Late Fee Rules', value: 'Configurable' },
            { label: 'Order States', value: '6' },
          ].map((s, i) => (
            <div key={i} className="bg-paper/5 px-6 py-5 text-center">
              <div className="font-display text-xl font-bold text-amber">{s.value}</div>
              <div className="text-paper/40 text-xs font-mono tracking-wide mt-1">{s.label}</div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
