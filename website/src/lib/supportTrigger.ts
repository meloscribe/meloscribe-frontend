export type SupportCategory = 'support' | 'bug';

export interface SupportTriggerPayload {
  category?: SupportCategory;
  errorContext?: string;
  email?: string;
  pageUrl?: string;
  message?: string;
}

const SUPPORT_EVENT = 'meloscribe:open-support';

/** Dispatches a global event to open the SupportModal with optional prefilled error context. */
export function openSupportModal(payload: SupportTriggerPayload = {}): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<SupportTriggerPayload>(SUPPORT_EVENT, { detail: payload }));
}

/** Subscribes to global support modal open events; returns an unsubscribe callback. */
export function onOpenSupportModal(handler: (payload: SupportTriggerPayload) => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const listener = (event: Event) => {
    const customEvent = event as CustomEvent<SupportTriggerPayload>;
    handler(customEvent.detail || {});
  };
  window.addEventListener(SUPPORT_EVENT, listener);
  return () => window.removeEventListener(SUPPORT_EVENT, listener);
}
