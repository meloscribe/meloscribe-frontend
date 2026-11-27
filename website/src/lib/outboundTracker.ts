export interface OutboundClickLog {
  id: string;
  target: string;
  source: 'studio_page' | 'download_page' | string;
  timestamp: string;
}

const LOCAL_STORAGE_KEY = 'meloscribe_outbound_events';

export const getApiBase = () => {
  if (typeof window !== 'undefined') {
    const h = window.location.hostname;
    if (h === 'localhost' || h === '127.0.0.1' || h.startsWith('192.168.') || h.startsWith('10.') || h.startsWith('172.')) {
      return `http://${h}:8787`;
    }
  }
  return import.meta.env.VITE_API_URL || 'https://api.meloscribe.dev';
};

export type ClickSurface = 'map_inspector' | 'gear_list' | 'library_teaser';
export type StudioMode = 'full_setup' | 'budget_midi';
export type StudioEventType = 'page_view' | 'mode_switch' | 'node_inspect' | 'acoustic_tip_open';

export interface NativeClickTrackPayload {
  slug: string;
  partner: string;
  target_url: string;
  click_surface?: ClickSurface;
  active_mode?: StudioMode;
  source_page: string;
}

export interface StudioFunnelEventPayload {
  event_type: StudioEventType;
  item_slug?: string;
  active_mode?: StudioMode;
  source_page?: string;
}

function sendNonBlockingBeacon(endpoint: string, bodyObj: Record<string, unknown>): void {
  try {
    const url = `${getApiBase()}${endpoint}`;
    const body = JSON.stringify(bodyObj);

    if (typeof navigator !== 'undefined' && navigator.sendBeacon) {
      const blob = new Blob([body], { type: 'application/json' });
      if (navigator.sendBeacon(url, blob)) return;
    }

    fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      keepalive: true,
    }).catch(() => {
      // Non-blocking fail-safe
    });
  } catch {
    // Non-blocking fail-safe
  }
}

/**
 * Logs privacy-first cookie-free Studio funnel events (page_view, mode_switch, node_inspect, acoustic_tip_open).
 */
export function trackStudioEvent(payload: StudioFunnelEventPayload): void {
  sendNonBlockingBeacon('/api/track-studio-event', {
    event_type: payload.event_type,
    item_slug: payload.item_slug || undefined,
    active_mode: payload.active_mode || undefined,
    source_page: payload.source_page || (typeof window !== 'undefined' ? window.location.pathname : '/studio'),
  });
}

/**
 * Logs native affiliate clicks (e.g. Amazon direct links without /go/ redirect)
 * via non-blocking sendBeacon / keepalive fetch to /api/track-click.
 */
export function trackAmazonClick(payload: NativeClickTrackPayload): void {
  sendNonBlockingBeacon('/api/track-click', {
    slug: payload.slug,
    partner: payload.partner || 'amazon',
    target_url: payload.target_url,
    click_surface: payload.click_surface || 'gear_list',
    active_mode: payload.active_mode || undefined,
    source_page: payload.source_page || (typeof window !== 'undefined' ? window.location.pathname : '/studio'),
  });
}

/**
 * Dispatches an outbound recommendation click asynchronously and non-blockingly.
 * Uses neutral endpoint naming to prevent client-side adblock / Brave Shields false positives.
 */
export function onOutboundClick(target: string, source: 'studio_page' | 'download_page' | string): void {
  const timestamp = new Date().toISOString();
  const clickId = `${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

  // 1. Instant local persistence for offline reliability
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    const clicks: OutboundClickLog[] = raw ? JSON.parse(raw) : [];
    clicks.unshift({
      id: clickId,
      target,
      source,
      timestamp,
    });
    if (clicks.length > 500) clicks.length = 500;
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(clicks));
  } catch (err) {
    console.warn('[OutboundEvents] LocalStorage write failed:', err);
  }

  // 2. Non-blocking beacon or fetch keepalive to neutral backend route
  try {
    const url = `${getApiBase()}/api/events/outbound`;
    const payload = JSON.stringify({ target, source, partnerId: target });

    if (typeof navigator !== 'undefined' && navigator.sendBeacon) {
      const blob = new Blob([payload], { type: 'application/json' });
      const sent = navigator.sendBeacon(url, blob);
      if (sent) return;
    }

    fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: payload,
      keepalive: true,
    }).catch(() => {
      // Non-blocking fail-safe
    });
  } catch (_) {
    // Non-blocking
  }
}

/**
 * Retrieves locally cached outbound clicks.
 */
export function getLocalOutboundClicks(): OutboundClickLog[] {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}
