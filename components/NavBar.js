import { useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';

const navLinks = [
  { href: '/', label: 'Home' },
  { href: '/calculator/', label: 'Calculator' },
  { href: '/plot2d/', label: '2D Plot' },
  { href: '/plot3d/', label: '3D Plot' },
  { href: '/matrix/', label: 'Matrix' },
  { href: '/applications/', label: 'Applications' },
  { href: '/latex/', label: 'LaTeX' },
  { href: '/stats/', label: 'Statistics' },
  { href: '/newton/', label: 'Newton' },
];

export default function NavBar() {
  const [isOpen, setIsOpen] = useState(false);
  const toggleRef = useRef(null);
  const router = useRouter();

  const isActive = (href) => {
    if (href === '/') {
      return router.pathname === '/';
    }
    return router.pathname === href.replace(/\/$/, '');
  };

  return (
    <nav
      className="navbar"
      aria-label="Primary"
      onKeyDown={(e) => {
        if (e.key === 'Escape' && isOpen) {
          setIsOpen(false);
          toggleRef.current?.focus();
        }
      }}
    >
      <div className="navbar-inner">
        <Link href="/" className="navbar-brand">
          <span>MathHelper</span>
        </Link>

        <button
          ref={toggleRef}
          type="button"
          className="navbar-toggle"
          onClick={() => setIsOpen(!isOpen)}
          aria-label="Menu"
          aria-expanded={isOpen}
          aria-controls="primary-links"
        >
          <span></span>
          <span></span>
          <span></span>
        </button>

        <ul id="primary-links" className={`navbar-links ${isOpen ? 'open' : ''}`}>
          {navLinks.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                className="navbar-link"
                aria-current={isActive(link.href) ? 'page' : undefined}
                onClick={() => setIsOpen(false)}
              >
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}
