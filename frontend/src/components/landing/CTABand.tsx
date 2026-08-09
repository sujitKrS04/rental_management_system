'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';

export function CTABand() {
  return (
    <section className="py-20 px-6 bg-violet text-paper relative overflow-hidden">
      {/* Background ticket lines */}
      <div className="absolute inset-0 opacity-10 pointer-events-none flex items-center justify-between">
        <div className="w-24 h-full border-r-2 border-dashed border-paper" />
        <div className="w-24 h-full border-l-2 border-dashed border-paper" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] as const }}
        className="max-w-4xl mx-auto text-center relative z-10"
      >
        <span className="font-mono text-xs uppercase tracking-widest text-paper/80 font-semibold block mb-3">
          READY FOR PRECISION?
        </span>

        <h2 className="font-display text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight text-paper mb-6">
          Stop tracking deposits in a spreadsheet.
        </h2>

        <p className="text-paper/80 text-base sm:text-lg max-w-xl mx-auto mb-8 font-body">
          Deploy an automated equipment rental workflow with live inventory, instant deposit holds, and late fee calculations today.
        </p>

        <Link
          href="/register"
          className="inline-flex items-center gap-3 bg-ink text-paper font-medium px-9 py-4 text-sm hover:bg-ink/90 transition-all duration-200 shadow-xl hover:scale-[1.02] active:scale-[0.98]"
        >
          <span>Create Account</span>
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
          </svg>
        </Link>
      </motion.div>
    </section>
  );
}
