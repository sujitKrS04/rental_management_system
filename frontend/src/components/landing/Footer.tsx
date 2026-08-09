'use client';

import Link from 'next/link';

export function Footer() {
  return (
    <footer className="bg-paper text-ink border-t border-ink/10 py-16 px-6">
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-10 pb-12 border-b border-ink/10">
          {/* Brand column */}
          <div className="md:col-span-2 space-y-4">
            <Link href="/" className="flex items-center gap-3">
              <div className="flex items-center gap-0">
                <div className="w-6 h-8 bg-violet rounded-sm flex items-center justify-center">
                  <span className="font-display font-black text-paper text-[9px] tracking-wider [writing-mode:vertical-lr] rotate-180">
                    RMS
                  </span>
                </div>
                <div className="w-[2px] h-8 border-l-2 border-dashed border-ink/30" />
                <div className="w-6 h-8 bg-ink/10 rounded-sm" />
              </div>
              <span className="font-display font-semibold text-sm text-ink tracking-wide">
                Rental Management System
              </span>
            </Link>

            <p className="text-ink/60 text-xs max-w-sm font-body leading-relaxed">
              Precision equipment rental management software featuring automated pricelists, barcode dispatches, security deposit holds, and late fee settlement.
            </p>

            <div className="inline-flex items-center border border-ink/20 bg-card text-[10px] font-mono mt-2 shadow-sm">
              <span className="bg-emerald text-paper px-2.5 py-0.5 uppercase font-semibold">
                RMS SYSTEM
              </span>
              <span className="border-l border-dashed border-ink/30 h-full" />
              <span className="text-ink/70 px-2.5 py-0.5 font-medium">ENTERPRISE EDITION</span>
            </div>
          </div>

          {/* Link columns */}
          <div>
            <h4 className="font-mono text-xs uppercase tracking-widest text-ink/50 mb-4 font-semibold">
              Product
            </h4>
            <ul className="space-y-2.5 text-xs text-ink/70 font-medium">
              <li><a href="#features" className="hover:text-violet transition-colors">Catalog Engine</a></li>
              <li><a href="#how-it-works" className="hover:text-violet transition-colors">Pickup & Return</a></li>
              <li><a href="#features" className="hover:text-violet transition-colors">Late Fee Rules</a></li>
              <li><a href="#features" className="hover:text-violet transition-colors">Deposit Settlement</a></li>
            </ul>
          </div>

          <div>
            <h4 className="font-mono text-xs uppercase tracking-widest text-ink/50 mb-4 font-semibold">
              Access
            </h4>
            <ul className="space-y-2.5 text-xs text-ink/70 font-medium">
              <li><Link href="/login" className="hover:text-violet transition-colors">Admin Portal</Link></li>
              <li><Link href="/login" className="hover:text-violet transition-colors">Customer Portal</Link></li>
              <li><Link href="/catalog" className="hover:text-violet transition-colors">Public Catalog</Link></li>
              <li><Link href="/register" className="hover:text-violet transition-colors">New Registration</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-mono text-xs uppercase tracking-widest text-ink/50 mb-4 font-semibold">
              Legal & Docs
            </h4>
            <ul className="space-y-2.5 text-xs text-ink/70 font-medium">
              <li><span className="text-ink/40">Terms of Service</span></li>
              <li><span className="text-ink/40">Privacy Policy</span></li>
              <li><span className="text-ink/40">API Documentation</span></li>
              <li><span className="text-ink/40">System Status</span></li>
            </ul>
          </div>
        </div>

        {/* Bottom row */}
        <div className="pt-8 flex flex-col sm:flex-row justify-between items-center gap-4 text-xs font-mono text-ink/50">
          <p>© {new Date().getFullYear()} RMS. All rights reserved.</p>
          <p>Rental Management System — Precision Operations</p>
        </div>
      </div>
    </footer>
  );
}
