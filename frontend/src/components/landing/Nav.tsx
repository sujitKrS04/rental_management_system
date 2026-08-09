'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Menu, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export function Nav() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    function handleScroll() {
      if (window.scrollY > 40) {
        setScrolled(true);
      } else {
        setScrolled(false);
      }
    }
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
          scrolled
            ? 'bg-paper/95 backdrop-blur-md border-b border-ink/10 py-3 shadow-sm'
            : 'bg-transparent py-5 border-b border-ink/5'
        }`}
      >
        <div className="max-w-7xl mx-auto px-6 md:px-8 flex items-center justify-between">
          {/* Logo Mark */}
          <Link href="/" className="flex items-center gap-3 group">
            <div className="flex items-center gap-0">
              <div className="w-7 h-9 bg-violet rounded-sm flex items-center justify-center transition-transform group-hover:scale-105">
                <span className="font-display font-black text-paper text-[10px] tracking-wider [writing-mode:vertical-lr] rotate-180">
                  RMS
                </span>
              </div>
              <div className="w-[2px] h-9 border-l-2 border-dashed border-ink/30" />
              <div className="w-7 h-9 bg-ink/10 rounded-sm" />
            </div>
            <span className="font-display font-semibold text-sm text-ink tracking-wide group-hover:text-violet transition-colors">
              Rental Management
            </span>
          </Link>

          {/* Desktop Nav Links */}
          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-ink/70">
            <a href="#features" className="hover:text-ink transition-colors py-1">
              Product
            </a>
            <a href="#how-it-works" className="hover:text-ink transition-colors py-1">
              How it works
            </a>
            <a href="#faq" className="hover:text-ink transition-colors py-1">
              FAQ
            </a>
          </nav>

          {/* Desktop Actions */}
          <div className="hidden md:flex items-center gap-3">
            <Link
              href="/login"
              className="text-sm font-medium text-ink/70 hover:text-ink transition-colors px-4 py-2"
            >
              Sign in
            </Link>
            <Link
              href="/register"
              className="text-sm font-medium bg-violet text-paper px-5 py-2 hover:bg-violet/90 transition-colors rounded-none shadow-sm"
            >
              Get started
            </Link>
          </div>

          {/* Mobile Hamburger */}
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="md:hidden p-2 text-ink/80 hover:text-ink focus:outline-none min-h-[44px] min-w-[44px] flex items-center justify-center"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </header>

      {/* Mobile Drawer Panel */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 bg-ink/50 backdrop-blur-sm md:hidden"
            onClick={() => setMobileOpen(false)}
          >
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="absolute top-0 right-0 bottom-0 w-3/4 max-w-xs bg-paper border-l border-ink/10 p-6 flex flex-col justify-between"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="space-y-6 pt-16">
                <nav className="flex flex-col gap-4 text-base font-medium text-ink/80">
                  <a
                    href="#features"
                    onClick={() => setMobileOpen(false)}
                    className="py-2.5 px-3 hover:bg-ink/5 hover:text-ink rounded transition-colors"
                  >
                    Product
                  </a>
                  <a
                    href="#how-it-works"
                    onClick={() => setMobileOpen(false)}
                    className="py-2.5 px-3 hover:bg-ink/5 hover:text-ink rounded transition-colors"
                  >
                    How it works
                  </a>
                  <a
                    href="#faq"
                    onClick={() => setMobileOpen(false)}
                    className="py-2.5 px-3 hover:bg-ink/5 hover:text-ink rounded transition-colors"
                  >
                    FAQ
                  </a>
                </nav>
              </div>

              <div className="space-y-3 pt-6 border-t border-ink/10">
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="block text-center text-sm font-medium text-ink/80 hover:text-ink py-3 border border-ink/20 rounded-none"
                >
                  Sign in
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMobileOpen(false)}
                  className="block text-center text-sm font-medium bg-violet text-paper py-3 hover:bg-violet/90 rounded-none"
                >
                  Get started
                </Link>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
