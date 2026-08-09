'use client';

import { motion } from 'framer-motion';

const STEPS = [
  {
    num: '01',
    label: 'Browse & Book',
    desc: 'Customer selects equipment, chooses rental period, and locks in booking with an upfront security deposit.',
    code: 'STP-RSV',
  },
  {
    num: '02',
    label: 'Pickup & Handover',
    desc: 'Admin executes barcode checklist verification, logs dispatch sequence, and hands over inspected gear.',
    code: 'STP-DSP',
  },
  {
    num: '03',
    label: 'Return & Settle',
    desc: 'Admin inspects return condition, auto-calculates late fees if overdue, and atomically settles the deposit.',
    code: 'STP-STL',
  },
];

export function HowItWorks() {
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.08,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] as const },
    },
  };

  return (
    <section id="how-it-works" className="py-24 px-6 bg-paper text-ink relative border-t border-ink/10">
      <div className="max-w-6xl mx-auto">
        <div className="text-center max-w-xl mx-auto mb-16">
          <span className="font-mono text-xs uppercase tracking-widest text-violet font-semibold block mb-2">
            THREE-STEP PROTOCOL
          </span>
          <h2 className="font-display text-3xl md:text-4xl font-bold tracking-tight text-ink">
            How the system operates.
          </h2>
        </div>

        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-50px' }}
          className="grid grid-cols-1 md:grid-cols-3 gap-6"
        >
          {STEPS.map((step) => (
            <motion.div
              key={step.num}
              variants={itemVariants}
              className="relative group bg-card border border-ink/15 p-6 flex flex-col justify-between transition-all duration-200 hover:border-violet/60 shadow-sm"
            >
              {/* Perforated top edge divider */}
              <div className="absolute top-0 left-0 right-0 h-1 border-t-2 border-dashed border-ink/20" />

              <div>
                <div className="flex items-center justify-between mb-6 pt-2">
                  <span className="font-mono text-2xl font-bold text-violet">{step.num}</span>
                  <span className="font-mono text-[10px] text-ink/50 tracking-wider uppercase font-semibold">
                    {step.code}
                  </span>
                </div>

                <h3 className="font-display text-lg font-semibold text-ink mb-2">
                  {step.label}
                </h3>

                <p className="text-ink/70 text-sm font-body leading-relaxed">
                  {step.desc}
                </p>
              </div>

              <div className="mt-8 pt-4 border-t border-ink/10 flex items-center justify-between text-[10px] font-mono text-ink/50 font-medium">
                <span>STAGE COMPLETE</span>
                <span className="w-2 h-2 rounded-full bg-emerald" />
              </div>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
