export type AnalyticsEventName =
  'page_view' | 'product_detail_open' | 'enquiry_submit_attempt' | 'enquiry_submit_success' | 'enquiry_submit_error';

export type AnalyticsEvent = {
  name: AnalyticsEventName;
  path?: string;
  label?: string;
};

/**
 * Privacy-first no-op analytics interface.
 * Sets zero cookies, performs zero third-party requests, and keeps PII out of payloads.
 */
export function useAnalytics() {
  const trackPageView = (_path: string) => {
    // Intentionally a no-op until a cookieless, consented backend endpoint is connected.
  };

  const trackEvent = (_event: AnalyticsEvent) => {
    // Intentionally a no-op until a cookieless, consented backend endpoint is connected.
  };

  return { trackPageView, trackEvent };
}
