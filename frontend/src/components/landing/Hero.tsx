'use client';

import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';

const PRODUCTS = [
  { name: 'DSLR Camera', tag: 'Photography', code: 'CAM-01' },
  { name: 'Aerial Drone', tag: 'Videography', code: 'DRN-02' },
  { name: '4K Projector', tag: 'Events', code: 'PRJ-01' },
  { name: 'PA Speaker', tag: 'Audio', code: 'SPK-01' },
  { name: 'LED Studio Light', tag: 'Lighting', code: 'LGT-01' },
  { name: 'Laptop (M3)', tag: 'Computing', code: 'LPT-01' },
];

export function Hero() {
  const shouldReduceMotion = useReducedMotion();

  // Animation variants
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: shouldReduceMotion ? 0 : 0.15,
        delayChildren: 0.1,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: shouldReduceMotion ? 0 : 16 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.4, ease: [0.16, 1, 0.3, 1] as const },
    },
  };

  return (
    <section className="relative min-h-screen flex flex-col justify-center items-center px-6 pt-28 pb-16 overflow-hidden bg-paper text-ink">
      {/* Background product ticket grid — hidden on mobile, decorative on desktop */}
      <div className="absolute inset-0 overflow-hidden opacity-[0.06] pointer-events-none hidden md:block">
        <div className="absolute top-12 left-12 grid grid-cols-4 gap-6 rotate-[-7deg] scale-110">
          {[...PRODUCTS, ...PRODUCTS, ...PRODUCTS].map((p, i) => (
            <div
              key={i}
              className="w-36 h-48 border border-ink/30 flex flex-col justify-between p-3.5 bg-card"
            >
              <div className="flex justify-between items-center">
                <span className="font-mono text-[9px] tracking-widest text-ink/70 font-semibold">{p.code}</span>
                <span className="w-1.5 h-1.5 rounded-full bg-violet" />
              </div>
              <div>
                <span className="text-[10px] uppercase font-mono text-ink/50 block font-medium">{p.tag}</span>
                <span className="font-display text-xs font-semibold text-ink">{p.name}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Hero content */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="relative z-10 text-center max-w-3xl mx-auto"
      >
        {/* Ticket stub badge */}
        <motion.div variants={itemVariants} className="inline-flex items-center mb-8 border border-ink/20 bg-card shadow-sm">
          <span className="bg-emerald text-paper text-[11px] font-mono tracking-widest px-3 py-1 uppercase font-semibold">
            RMS v2.4
          </span>
          <span className="border-l-2 border-dashed border-ink/20 h-full" />
          <span className="text-ink/70 text-[11px] font-mono px-3.5 py-1 tracking-wide font-medium">
            ENTERPRISE EDITION
          </span>
        </motion.div>

        {/* Headline */}
        <motion.h1
          variants={itemVariants}
          className="font-display text-4xl sm:text-5xl md:text-6xl font-bold text-ink leading-[1.08] tracking-tight mb-6"
        >
          Every rental,
          <br />
          <span className="text-violet">tracked to the minute it&apos;s late.</span>
        </motion.h1>

        {/* Subhead */}
        <motion.p
          variants={itemVariants}
          className="text-ink/70 text-base sm:text-lg font-body mb-10 max-w-xl mx-auto leading-relaxed font-normal"
        >
          Security deposits held automatically. Late fees calculated to exact return windows. Verified pickup checklists with zero guesswork.
        </motion.p>

        {/* Dual CTA */}
        <motion.div variants={itemVariants} className="flex flex-col sm:flex-row gap-4 justify-center items-center">
          <Link
            href="/register"
            className="group relative inline-flex items-center gap-2.5 bg-violet text-paper font-medium px-8 py-3.5 text-sm hover:bg-violet/90 transition-all duration-200 shadow-md hover:scale-[1.02] active:scale-[0.98]"
          >
            {/* Ticket stub notch */}
            <span className="absolute -left-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-paper" />
            Create Account
            <svg className="w-4 h-4 transition-transform group-hover:translate-x-1" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
            </svg>
          </Link>

          <Link
            href="/login"
            className="inline-flex items-center gap-2 border border-ink/20 text-ink hover:text-violet hover:border-violet/40 font-medium px-8 py-3.5 text-sm transition-colors bg-card"
          >
            Sign In
          </Link>
        </motion.div>

        {/* Stats Row */}
        <motion.div
          variants={itemVariants}
          className="mt-16 sm:mt-20 grid grid-cols-3 gap-px border border-ink/15 max-w-xl mx-auto w-full bg-card shadow-sm overflow-hidden"
        >
          {[
            { label: 'Catalog Items', value: '30+' },
            { label: 'Late Fee Engine', value: 'Automated' },
            { label: 'Role Separation', value: 'Admin / Customer' },
          ].map((s, i) => (
            <div key={i} className="p-4 sm:p-5 text-center bg-card border-r border-ink/10 last:border-r-0">
              <div className="font-display text-lg sm:text-xl font-bold text-violet">{s.value}</div>
              <div className="text-ink/60 text-[10px] sm:text-xs font-mono tracking-wider mt-1 uppercase font-medium">
                {s.label}
              </div>
            </div>
          ))}
        </motion.div>
      </motion.div>
    </section>
  );
}
