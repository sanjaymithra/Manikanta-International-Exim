import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { site } from '@/content/site';

export function SiteNavigation() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [active, setActive] = useState('about');
  const navRef = useRef<HTMLElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const lockUntilRef = useRef<number>(0);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const sections = site.nav
      .map(({ href }) => document.querySelector<HTMLElement>(href))
      .filter((section): section is HTMLElement => Boolean(section));

    let frame = 0;
    const updateActive = () => {
      frame = 0;
      setScrolled(window.scrollY > 32);
      if (location.pathname !== '/' && location.pathname !== '/index.html') return;
      if (performance.now() < lockUntilRef.current || sections.length === 0) return;

      const atBottom =
        window.scrollY + window.innerHeight >= Math.max(document.documentElement.scrollHeight, document.body.scrollHeight) - 36;
      if (atBottom) {
        setActive(sections[sections.length - 1].id);
        return;
      }

      const triggerLine = window.innerHeight * 0.38;
      let currentId = sections[0].id;
      for (const section of sections) {
        if (section.getBoundingClientRect().top <= triggerLine) {
          currentId = section.id;
        }
      }
      setActive(currentId);
    };

    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(updateActive);
    };
    updateActive();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen((wasOpen) => {
          if (wasOpen) toggleRef.current?.focus();
          return false;
        });
      }
    };
    const closeOnOutsideClick = (event: PointerEvent) => {
      if (navRef.current && !navRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    window.addEventListener('keydown', closeOnEscape);
    document.addEventListener('pointerdown', closeOnOutsideClick);

    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      window.cancelAnimationFrame(frame);
      window.removeEventListener('keydown', closeOnEscape);
      document.removeEventListener('pointerdown', closeOnOutsideClick);
    };
  }, [location.pathname]);

  const navigateAnchor = (event: React.MouseEvent<HTMLAnchorElement>, selector: string) => {
    setMenuOpen(false);
    const id = selector.slice(1);
    if (id && id !== 'top') {
      lockUntilRef.current = performance.now() + 1100;
      setActive(id);
    } else if (id === 'top') {
      lockUntilRef.current = performance.now() + 1100;
      setActive('about');
    }
    if (location.pathname !== '/' && location.pathname !== '/index.html') {
      event.preventDefault();
      navigate(`/${selector}`);
    }
  };

  return (
    <>
      <a className="announcement" href={`mailto:${site.contact.email}`}>
        <span>{site.announcement}</span>
      </a>
      <header ref={navRef} className={`site-nav${scrolled ? ' is-scrolled' : ''}${menuOpen ? ' menu-open' : ''}`}>
        <a className="brand-lockup" href="#top" onClick={(event) => navigateAnchor(event, '#top')}>
          <img className="brand-logo" src="/logo-mie-transparent.webp" width={46} height={46} alt="" />
          <span className="brand-text">
            <span className="brand-name">{site.brandLead}</span>
            <span className="brand-caption">{site.brandTrail}</span>
          </span>
          <span className="sr-only"> home</span>
        </a>
        <nav className="nav-links" id="primary-navigation" aria-label={site.ui.mainNavigation}>
          {site.nav.map((item) => (
            <a
              key={item.href}
              href={item.href}
              aria-current={location.pathname === '/' && active === item.href.slice(1) ? 'location' : undefined}
              onClick={(event) => navigateAnchor(event, item.href)}
            >
              {item.label}
            </a>
          ))}
        </nav>
        <div className="nav-cta">
          <a className="button button-small" data-magnetic href="#enquiry" onClick={(event) => navigateAnchor(event, '#enquiry')}>
            {site.ui.navEnquire} <span aria-hidden="true">↗</span>
          </a>
        </div>
        <button
          ref={toggleRef}
          className="menu-toggle"
          type="button"
          aria-label={menuOpen ? site.ui.closeNavigation : site.ui.openNavigation}
          aria-expanded={menuOpen}
          aria-controls="primary-navigation"
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span />
        </button>
        <span className="nav-route" aria-hidden="true" />
      </header>
    </>
  );
}
