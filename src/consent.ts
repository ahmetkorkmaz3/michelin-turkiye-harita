/** The cookie choice. Google Tag Manager (and its cookies) loads only after the user says yes.
    The choice stays in the browser, so the banner shows only once. */
const KEY = 'michelin-tr-2027:cookie-consent';

export type Consent = 'granted' | 'denied';

export function loadConsent(store: Pick<Storage, 'getItem'> = localStorage): Consent | null {
  try {
    const v = store.getItem(KEY);
    return v === 'granted' || v === 'denied' ? v : null;
  } catch {
    return null;
  }
}

export function saveConsent(v: Consent, store: Pick<Storage, 'setItem'> = localStorage): void {
  try {
    store.setItem(KEY, v);
  } catch {
    // Private mode: the banner shows again on the next visit.
  }
}

/** Shows the cookie banner when the user has not chosen yet. Calls onGrant at once when the user said yes before. */
export function mountConsent(onGrant: () => void, doc: Document = document, store: Storage = localStorage): void {
  const now = loadConsent(store);
  if (now === 'granted') onGrant();
  if (now) return;
  const el = doc.createElement('div');
  el.className = 'consent';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-live', 'polite');
  el.setAttribute('aria-label', 'Çerez tercihi');
  el.innerHTML = `
    <p class="consent__text">
      Bu site, ziyaretleri saymak için Google Tag Manager üzerinden istatistik çerezleri kullanır.
      İzin verirseniz bu çerezler yüklenir. Gittiğiniz restoranların listesi yalnızca sizin tarayıcınızda kalır.
      Bu site bağımsız bir projedir. Resmî MICHELIN sitesi değildir.
    </p>
    <div class="consent__actions">
      <button type="button" class="consent__button" data-choice="denied">Reddet</button>
      <button type="button" class="consent__button is-primary" data-choice="granted">Kabul et</button>
    </div>`;
  el.querySelectorAll<HTMLButtonElement>('.consent__button').forEach((b) =>
    b.addEventListener('click', () => {
      const v = b.dataset.choice as Consent;
      saveConsent(v, store);
      el.remove();
      if (v === 'granted') onGrant();
    }),
  );
  doc.body.append(el);
}
