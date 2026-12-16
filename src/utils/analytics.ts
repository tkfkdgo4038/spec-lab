// Lightweight analytics bridge: forwards automatically to GA4 (window.gtag) or Vercel Analytics (window.va) once enabled

declare global {
  interface Window {
    gtag?: (command: string, eventName: string, params?: Record<string, unknown>) => void;
    va?: (command: string, params?: Record<string, unknown>) => void;
  }
}

export type AnalyticsEvent =
  | 'test_start'
  | 'test_complete'
  | 'test_retry'
  | 'challenge_share'
  | 'challenge_received'
  | 'card_download'
  | 'result_view';

export function trackEvent(event: AnalyticsEvent, params?: Record<string, string | number | boolean>): void {
  if (typeof window === 'undefined') return;
  try {
    if (typeof window.gtag === 'function') {
      window.gtag('event', event, params);
    }
    if (typeof window.va === 'function') {
      window.va('event', { name: event, ...params });
    }
  } catch {
    // Never break gameplay due to analytics
  }
}
