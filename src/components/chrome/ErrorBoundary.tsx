import { Component, type ErrorInfo, type ReactNode } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { site } from '@/content/site';

type Props = {
  children: ReactNode;
  scope?: 'app' | 'section';
  sectionName?: string;
};

type State = {
  hasError: boolean;
};

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Recalculate downstream ScrollTrigger pin offsets when a section renders its fallback height.
    window.requestAnimationFrame(() => ScrollTrigger.refresh());
  }

  private handleReset = () => {
    if (typeof window !== 'undefined' && window.location.search.includes('sectionError=')) {
      const next = new URLSearchParams(window.location.search);
      next.delete('sectionError');
      const query = next.toString();
      window.history.replaceState(null, '', `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`);
    }
    this.setState({ hasError: false }, () => {
      window.requestAnimationFrame(() => ScrollTrigger.refresh());
    });
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    if (this.props.scope === 'section') {
      return (
        <section className="section section-error" aria-label={this.props.sectionName ?? 'Section fallback'}>
          <div className="section-inner">
            <div className="status-card status-card-inline">
              <p className="section-kicker">Section notice</p>
              <h2>{this.props.sectionName ? `${this.props.sectionName} could not load.` : 'Something went wrong.'}</h2>
              <p>
                You can retry loading this section or contact us directly at{' '}
                <a className="status-email-link" href={`mailto:${site.contact.email}`}>
                  {site.contact.email}
                </a>
                .
              </p>
              <div className="status-actions">
                <button className="button button-small" type="button" onClick={this.handleReset}>
                  Retry section
                </button>
                <a className="button button-outline button-small" href="#enquiry">
                  Enquire directly <span aria-hidden="true">↗</span>
                </a>
              </div>
            </div>
          </div>
        </section>
      );
    }

    return (
      <main id="main-content" className="status-page">
        <div className="status-card">
          <img src="/logo-mie-transparent.webp" width={56} height={56} alt="" />
          <p className="section-kicker">500 / Unexpected Error</p>
          <h1>Something went wrong.</h1>
          <p>
            Please reload the page or reach our desk directly at{' '}
            <a className="status-email-link" href={`mailto:${site.contact.email}`}>
              {site.contact.email}
            </a>
            .
          </p>
          <div className="status-actions">
            <a className="button" href="/">
              Back to home <span aria-hidden="true">↗</span>
            </a>
            <button className="button button-outline" type="button" onClick={() => window.location.reload()}>
              Reload page
            </button>
          </div>
        </div>
      </main>
    );
  }
}
