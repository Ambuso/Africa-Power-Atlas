import Link from 'next/link';
import { Brand } from './BrandMark';
import { SITE_NAV } from './nav';
import { SiteHeader } from './SiteHeader';

export { Brand, SiteHeader };

export function SiteFooter() {
  return (
    <footer className="kw-footer">
      <div className="kw-footer-inner">
        <div>
          <Brand />
          <p>Our continent. A clearer picture.</p>
        </div>
        <nav aria-label="Footer navigation">
          {SITE_NAV.map((item) => <Link key={item.href} href={item.href}>{item.label}</Link>)}
          <a href="https://github.com/Ambuso/Africa-Power-Atlas" target="_blank" rel="noreferrer">
            GitHub <span aria-hidden="true">↗</span><span className="kw-sr-only"> (opens in a new tab)</span>
          </a>
        </nav>
        <p className="kw-footer-meta">Built by Ambuso · MapKwetu {new Date().getFullYear()}</p>
      </div>
    </footer>
  );
}
