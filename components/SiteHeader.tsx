'use client';

import Link from 'next/link';
import { useState } from 'react';
import Logo from './Logo';
import AccountMenu from './AccountMenu';
import { STUDIO } from '@/lib/locations';

const links = [
  { href: '/#services', label: 'Services' },
  { href: '/#process', label: 'How it works' },
  { href: '/#collection', label: 'Collection' },
  { href: '/#faq', label: 'FAQ' },
];

export default function SiteHeader() {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-line/80 bg-paper/95 backdrop-blur supports-[backdrop-filter]:bg-paper/85">
      <div className="shell flex h-[74px] items-center justify-between gap-6">
        <Logo />

        <nav className="hidden items-center gap-7 lg:flex" aria-label="Main">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="text-[13.5px] font-medium text-ink/75 transition-colors hover:text-forest"
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-1 sm:flex">
          <AccountMenu />
          <a
            href={`tel:${STUDIO.phoneHref}`}
            className="hidden px-2 py-2 text-[12.5px] font-medium text-ink/75 transition-colors hover:text-forest xl:block"
          >
            {STUDIO.phone}
          </a>
          <Link
            href="/orders"
            className="px-2.5 py-2 text-[13px] font-medium text-ink/75 transition-colors hover:text-forest"
          >
            Track an order
          </Link>
          <Link href="/book" className="btn-primary !min-h-[42px] !py-2.5 !px-5">
            Start an order
            <span aria-hidden="true">→</span>
          </Link>
        </div>

        <button
          type="button"
          className="flex h-11 w-11 items-center justify-center border border-line bg-cream text-forest lg:hidden"
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
          aria-controls="mobile-menu"
          onClick={() => setOpen((v) => !v)}
        >
          <span className="relative block h-3.5 w-5" aria-hidden="true">
            <span
              className={`absolute left-0 top-0 h-[1.5px] w-5 bg-current transition-transform ${
                open ? 'translate-y-[6px] rotate-45' : ''
              }`}
            />
            <span
              className={`absolute left-0 top-[6px] h-[1.5px] w-5 bg-current transition-opacity ${
                open ? 'opacity-0' : ''
              }`}
            />
            <span
              className={`absolute left-0 top-[12px] h-[1.5px] w-5 bg-current transition-transform ${
                open ? '-translate-y-[6px] -rotate-45' : ''
              }`}
            />
          </span>
        </button>
      </div>

      {open && (
        <div id="mobile-menu" className="border-t border-line bg-paper lg:hidden">
          <nav className="shell flex flex-col py-3" aria-label="Mobile">
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setOpen(false)}
                className="border-b border-line/70 py-3 text-[15px] text-ink/80"
              >
                {l.label}
              </Link>
            ))}
            <AccountMenu mobile />
            <Link
              href="/orders"
              onClick={() => setOpen(false)}
              className="border-b border-line/70 py-3 text-[15px] text-ink/80"
            >
              Track an order — see status
            </Link>
            <Link
              href="/book"
              onClick={() => setOpen(false)}
              className="btn-primary mt-4 mb-3 w-full"
            >
              Start an order →
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
