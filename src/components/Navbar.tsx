import { useState } from 'react';
import { NAV_LINKS } from '../data/portfolio';

export default function Navbar({ isHome = true }: { isHome?: boolean }) {
  const [open, setOpen] = useState(false);
  const hrefFor = (hash: string) => (isHome ? hash : `/${hash}`);

  return (
    <header className="nav-wrap">
      <nav className="nav" aria-label="Primary">
        <a href={isHome ? '#top' : '/'} className="logo" onClick={() => setOpen(false)}>
          DS<span>.</span>
        </a>
        <div className={`nav-links ${open ? 'open' : ''}`} id="navLinks">
          {NAV_LINKS.map((l) => (
            <a key={l.href} href={hrefFor(l.href)} onClick={() => setOpen(false)}>
              {l.label}
            </a>
          ))}
          <a href={hrefFor('#contact')} className="nav-cta" onClick={() => setOpen(false)}>
            Contact
          </a>
        </div>
        <div className="nav-actions">
          <button
            className={`menu-btn ${open ? 'active' : ''}`}
            aria-label="Menu"
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            <span />
            <span />
          </button>
        </div>
      </nav>
    </header>
  );
}
