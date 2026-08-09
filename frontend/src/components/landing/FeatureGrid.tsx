'use client';

import { motion } from 'framer-motion';

const FEATURES = [
  {
    code: 'F-01',
    title: 'Live Operations Dashboard',
    desc: 'Real-time monitoring of total active rentals, pending dispatches, overdue returns, and monthly revenue metrics.',
    tag: 'ANALYTICS',
  },
  {
    code: 'F-02',
    title: 'Automated Late-Fee Engine',
    desc: 'Configurable hourly, daily, and weekly fee rules evaluated automatically against return timestamps.',
    tag: 'PRICING',
  },
  {
    code: 'F-03',
    title: 'Atomic Deposit Settlement',
    desc: 'Security deposit holds with single-click admin refund/deduction settlements and complete audit log history.',
    tag: 'FINANCE',
  },
  {
    code: 'F-04',
    title: 'Barcode Checklist Verification',
    desc: 'Mobile-ready scanner integration to verify SKU equipment items during pickup and return handovers.',
    tag: 'LOGISTICS',
  },
  {
    code: 'F-05',
    title: 'In-App Notification Dispatch',
    desc: 'Real-time alert engine delivering pickup schedules, late return notices, and payment receipts.',
    tag: 'SYSTEM',
  },
  {
    code: 'F-06',
    title: 'Dual-Role Architecture',
    desc: 'Strict role separation between self-service customer portal users and operational admin managers.',
    tag: 'SECURITY',
  },
];

export function FeatureGrid() {
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.06,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 16 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.4, ease: [0.16, 1, 0.3, 1] as const },
    },
  };

  return (
    <section id="features" className="py-24 px-6 bg-paper text-ink relative border-t border-ink/10">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-16 gap-4">
          <div>
            <span className="font-mono text-xs uppercase tracking-widest text-violet font-semibold block mb-2">
              VERIFIED ARCHITECTURE
            </span>
            <h2 className="font-display text-3xl md:text-4xl font-bold tracking-tight text-ink">
              Engineered for absolute control.
            </h2>
          </div>
          <p className="text-ink/60 text-sm max-w-sm font-body">
            Every feature below is implemented and functional in the RMS platform today.
          </p>
        </div>

        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-50px' }}
          className="grid grid-cols-1 md:grid-cols-3 gap-5"
        >
          {FEATURES.map((f) => (
            <motion.div
              key={f.code}
              variants={itemVariants}
              className="relative bg-card border border-ink/15 p-6 hover:border-violet/60 transition-colors duration-200 group shadow-sm"
            >
              {/* Ticket stub header row */}
              <div className="flex items-center justify-between pb-3 mb-4 border-b border-ink/10">
                <span className="font-mono text-xs font-bold text-violet bg-violet/10 px-2 py-0.5 border border-violet/30">
                  {f.code}
                </span>
                <span className="font-mono text-[10px] text-ink/50 tracking-wider font-medium uppercase">
                  {f.tag}
                </span>
              </div>

              <h3 className="font-display text-base font-semibold text-ink mb-2 group-hover:text-violet transition-colors">
                {f.title}
              </h3>

              <p className="text-ink/70 text-xs leading-relaxed font-body">
                {f.desc}
              </p>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
