'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useId, useRef, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { Brand } from './BrandMark';
import { SITE_NAV } from './nav';


/**
 * The one MapKwetu header. `variant="app"` spans the full width for the
 * full-screen tools (atlas, intelligence); the default sits in the content column.
 */
export function SiteHeader({ variant = 'site' }: { variant?: 'site' | 'app' }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => { setOpen(false); }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { setOpen(false); buttonRef.current?.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <header className={`kw-header${variant === 'app' ? ' kw-header-app' : ''}${open ? ' is-open' : ''}`}>
      <div className="kw-header-inner">
        <Brand />
        <button
          ref={buttonRef}
          type="button"
          className="kw-menu-button"
          aria-expanded={open}
          aria-controls={menuId}
          onClick={() => setOpen((value) => !value)}
        >
          {open ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
          <span>Menu</span>
        </button>
        <nav id={menuId} className="kw-nav" aria-label="Main navigation">
          {SITE_NAV.map((item) => {
            const current = pathname === item.href;
            return (
              <Link key={item.href} href={item.href} aria-current={current ? 'page' : undefined} onClick={() => setOpen(false)}>
                {item.label}
              </Link>
            );
          })}
          <Link href="/#request" className="kw-button kw-button-small kw-header-cta" onClick={() => setOpen(false)}>
            Prepare a brief
          </Link>
        </nav>
      </div>
    </header>
  );
}
