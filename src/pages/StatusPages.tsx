import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { site } from '@/content/site';

type StatusShellProps = {
  code: string;
  title: string;
  description: string;
  animatedOrbit?: boolean;
  actionLabel?: string;
  actionTo?: string;
};

function StatusShell({
  code,
  title,
  description,
  animatedOrbit = false,
  actionLabel = 'Back to home',
  actionTo = '/',
}: StatusShellProps) {
  return (
    <main id="main-content" className="status-page">
      <div className="status-card">
        <div className={`status-emblem${animatedOrbit ? ' has-orbit' : ''}`}>
          <img src="/logo-mie-transparent.webp" width={60} height={60} alt="" />
          {animatedOrbit && (
            <svg className="status-orbit" viewBox="0 0 100 100" aria-hidden="true">
              <circle cx="50" cy="50" r="44" />
            </svg>
          )}
        </div>
        <p className="section-kicker">{code}</p>
        <h1>{title}</h1>
        <p>{description}</p>
        <p className="status-contact-note">
          Direct desk:{' '}
          <a className="status-email-link" href={`mailto:${site.contact.email}`}>
            {site.contact.email}
          </a>
        </p>
        <div className="status-actions">
          <Link className="button" to={actionTo}>
            {actionLabel} <span aria-hidden="true">↗</span>
          </Link>
        </div>
      </div>
    </main>
  );
}

export function NotFoundPage() {
  return (
    <StatusShell code="404 / Page Not Found" title={site.notFound.title} description={site.notFound.message} animatedOrbit />
  );
}

export function ServerErrorPage() {
  return (
    <StatusShell
      code="500 / Service Notice"
      title="Something went wrong."
      description="We encountered an unexpected display issue. Please return home or contact us directly by email."
    />
  );
}

export function ForbiddenPage() {
  return (
    <StatusShell
      code="403 / Access Denied"
      title="Access restricted."
      description="You do not have permission to view this location. Return to the main site or reach out directly."
    />
  );
}

export function MaintenancePage() {
  return (
    <StatusShell
      code="Maintenance Notice"
      title="Scheduled update in progress."
      description="Our catalog portal is briefly undergoing maintenance. You can still send export enquiries directly by email."
      actionLabel="Try home"
    />
  );
}

export function OfflineBanner() {
  const [offline, setOffline] = useState(() => (typeof navigator !== 'undefined' ? !navigator.onLine : false));

  useEffect(() => {
    const goOffline = () => setOffline(true);
    const goOnline = () => setOffline(false);
    window.addEventListener('offline', goOffline);
    window.addEventListener('online', goOnline);
    return () => {
      window.removeEventListener('offline', goOffline);
      window.removeEventListener('online', goOnline);
    };
  }, []);

  if (!offline) return null;

  return (
    <div className="offline-banner" role="status" aria-live="polite">
      <span>You appear to be offline. Prefilled email & WhatsApp links require a connection to send.</span>
    </div>
  );
}
