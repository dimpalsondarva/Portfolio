import { useState } from 'react';

const NAV_ITEMS = [
  { label: 'About', href: '/about/' },
  { label: 'Education', href: '/about/#education' },
  { label: 'Skills', href: '/about/#skills' },
  { label: 'Projects', href: '/about/#projects' },
] as const;

export default function Navbar() {
  const [open, setOpen] = useState(false);

  return (
    <header className="nav-wrap">
      <nav className="nav" aria-label="Primary">
        <a href="/" className="logo" onClick={() => setOpen(false)}>
          DS<span>.</span>
        </a>
        <div className={`nav-links ${open ? 'open' : ''}`} id="navLinks">
          {NAV_ITEMS.map((item) => (
            <a key={item.href} href={item.href} onClick={() => setOpen(false)}>
              {item.label}
            </a>
          ))}
          <a href="/contact/" className="nav-cta" onClick={() => setOpen(false)}>
            Contact
          </a>
        </div>
        <div className="nav-actions">
          <button
            className={`menu-btn ${open ? 'active' : ''}`}
            type="button"
            aria-label="Menu"
            aria-expanded={open}
            onClick={() => setOpen((value) => !value)}
          >
            <span />
            <span />
          </button>
        </div>
      </nav>
    </header>
  );
}
