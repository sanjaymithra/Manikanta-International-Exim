import { site } from '@/content/site';

function WhyIcon({ index }: { index: number }) {
  const paths = [
    <>
      <path d="M4 19h16M6 16V8h12v8M9 8V5h6v3M12 5V3" />
      <path d="M3 19h18" />
    </>,
    <>
      <path d="M4 20c3-6 5-10 8-14 3 4 5 8 8 14" />
      <path d="M7 15h10M9 11h6" />
    </>,
    <>
      <path d="M5 5h14v14H5z" />
      <path d="m8 9 2 2 5-5M8 15h8" />
    </>,
  ];
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[index]}
    </svg>
  );
}

export function WhySection() {
  if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('sectionError') === 'why') {
    throw new Error('Simulated section boundary verification');
  }

  return (
    <section id="why" className="section why-section" aria-labelledby="why-title">
      <div className="section-inner why-layout">
        <div className="why-intro" data-reveal>
          <p className="section-kicker">
            <span className="section-number">{site.why.number}</span>
            <span>/</span>
            {site.why.eyebrow}
          </p>
          <h2 id="why-title">{site.why.heading}</h2>
          <p>{site.why.intro}</p>
        </div>
        <div className="why-right">
          <div className="why-stack">
            {site.why.cards.map((card, index) => (
              <article className="why-card" data-reveal key={card.title}>
                <span className="why-icon">
                  <WhyIcon index={index} />
                </span>
                <div>
                  <h3>{card.title}</h3>
                  <p>{card.text}</p>
                </div>
              </article>
            ))}
          </div>
          <article className="sample-enquiry" data-reveal>
            <div className="sample-label">
              <span>{site.why.sampleEyebrow}</span>
              <span>{site.shortName}</span>
            </div>
            <h3>{site.why.sampleTitle}</h3>
            {site.why.sampleRows.map(([label, value]) => (
              <div className="sample-row" key={label}>
                <span>{label}</span>
                <b>{value}</b>
              </div>
            ))}
            <p className="sample-foot">{site.why.sampleFoot}</p>
          </article>
        </div>
      </div>
    </section>
  );
}
