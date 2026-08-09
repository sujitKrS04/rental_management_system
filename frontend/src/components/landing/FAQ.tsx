'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown } from 'lucide-react';

const FAQS = [
  {
    q: 'Is this a real payment integration or a demo gateway?',
    a: 'RMS includes a production-architected mock gateway that simulates real-time card authorization, decline states, and dual-charge transactions (rental fee + security deposit) within an atomic Prisma database transaction.',
    code: 'FAQ-01',
  },
  {
    q: 'What happens if a customer returns an item late?',
    a: 'The system automatically evaluates the return timestamp against the assigned late fee rule (hourly, daily, or weekly rate). Late charges are computed instantly and appended to the return settlement invoice.',
    code: 'FAQ-02',
  },
  {
    q: 'Can pricing vary by rental period or seasonal dates?',
    a: 'Yes. Pricelists allow defining variable rates per product variant and rental period (e.g. 4-hour, daily, weekend), with optional date-range validity windows for seasonal rate adjustments.',
    code: 'FAQ-03',
  },
  {
    q: 'How are customer and admin access controls separated?',
    a: 'Authentication is enforced via JWT cookies and role middleware. Portal customers can only access their catalog, active rentals, and invoices, while Admins manage inventory, dispatch schedules, repairs, and deposit refunds.',
    code: 'FAQ-04',
  },
  {
    q: 'How does barcode verification work during handover?',
    a: 'During pickup or return, admins use the built-in camera scanner or manual SKU entry. Scanning verifies each item against the order checklist before allowing pickup dispatch or return settlement.',
    code: 'FAQ-05',
  },
];

export function FAQ() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  function toggle(idx: number) {
    setOpenIndex(openIndex === idx ? null : idx);
  }

  return (
    <section id="faq" className="py-24 px-6 bg-paper text-ink relative border-t border-ink/10">
      <div className="max-w-4xl mx-auto">
        <div className="text-center max-w-xl mx-auto mb-16">
          <span className="font-mono text-xs uppercase tracking-widest text-violet font-semibold block mb-2">
            SYSTEM SPECIFICATIONS
          </span>
          <h2 className="font-display text-3xl md:text-4xl font-bold tracking-tight text-ink">
            Frequently asked questions.
          </h2>
        </div>

        <div className="space-y-4">
          {FAQS.map((faq, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div
                key={faq.code}
                className="bg-card border border-ink/15 shadow-sm overflow-hidden transition-colors hover:border-ink/30"
              >
                {/* Perforated divider header */}
                <button
                  onClick={() => toggle(idx)}
                  className="w-full text-left p-5 md:p-6 flex items-center justify-between gap-4 focus:outline-none"
                >
                  <div className="flex items-center gap-4">
                    <span className="font-mono text-xs text-violet font-bold bg-violet/10 px-2 py-0.5 border border-violet/30 shrink-0">
                      {faq.code}
                    </span>
                    <span className="font-display text-base font-semibold text-ink">
                      {faq.q}
                    </span>
                  </div>
                  <ChevronDown
                    className={`w-5 h-5 text-ink/60 transition-transform duration-250 shrink-0 ${
                      isOpen ? 'rotate-180 text-violet' : ''
                    }`}
                  />
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.25, ease: 'easeOut' }}
                    >
                      <div className="px-5 pb-6 md:px-6 md:pb-6 text-ink/70 text-sm leading-relaxed font-body border-t border-dashed border-ink/15 pt-4">
                        {faq.a}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
