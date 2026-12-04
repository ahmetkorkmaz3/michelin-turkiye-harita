/** Google Tag Manager. It loads only in the built site, so local work does not count as visits. */
export const GTM_ID = 'GTM-P8FN4QVN';

type DataLayer = Record<string, unknown>[];
const layer = (): DataLayer => ((window as unknown as { dataLayer?: DataLayer }).dataLayer ??= []);

/** The standard GTM start: the "gtm.js" event first, then the container script. */
export function loadGtm(id = GTM_ID, doc: Document = document): void {
  layer().push({ 'gtm.start': Date.now(), event: 'gtm.js' });
  const s = doc.createElement('script');
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(id)}`;
  doc.head.append(s);
}

/** Sends one event to the dataLayer. A GTM trigger of type "Custom Event" with the same name picks it up. */
export function track(event: string, params: Record<string, unknown> = {}): void {
  layer().push({ event, ...params });
}
