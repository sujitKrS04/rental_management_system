'use client';

import { motion } from 'framer-motion';

export function AboutSection() {
  return (
    <section className="py-20 px-6 bg-paper text-ink relative border-t border-ink/10">
      <div className="max-w-4xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-50px' }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] as const }}
          className="relative bg-card border-2 border-dashed border-ink/20 p-8 md:p-12 overflow-hidden shadow-sm"
        >
          {/* Ticket stub corner notch */}
          <div className="absolute -top-3 -right-3 w-6 h-6 rounded-full bg-paper border border-ink/20" />
          <div className="absolute -bottom-3 -left-3 w-6 h-6 rounded-full bg-paper border border-ink/20" />

          {/* Header label */}
          <div className="flex items-center justify-between mb-6">
            <span className="font-mono text-xs uppercase tracking-widest text-violet font-semibold">
              CLAIM CHECK // PURPOSE & SCOPE
            </span>
            <span className="font-mono text-[10px] text-ink/40 font-medium">SYS-VER-2.4</span>
          </div>

          <h2 className="font-display text-2xl md:text-3xl font-bold text-ink mb-4 leading-tight">
            Built for equipment rental businesses that demand precision over manual tracking.
          </h2>

          <p className="text-ink/70 text-base md:text-lg leading-relaxed font-body">
            RMS bridges self-service customer bookings with strict admin operational workflows.
            By enforcing atomic security deposits, automated late-fee calculations, and verified barcode handovers,
            every asset returns on schedule — with zero financial ambiguity.
          </p>

          <div className="mt-8 pt-6 border-t border-ink/10 flex flex-wrap gap-6 text-xs font-mono text-ink/60">
            <div><span className="text-ink font-bold">01</span> / Dual-Role Portal</div>
            <div><span className="text-ink font-bold">02</span> / Automated Settlement</div>
            <div><span className="text-ink font-bold">03</span> / Barcode Verification</div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
