import {Link} from 'react-router';

const PICKUP_STORES = [
  {
    name: 'Prime Market',
    badge: 'Boutique principale',
    address: '155 Rue de Rome',
    city: '13006 Marseille',
    delay: 'Prêt sous 24h · Gratuit',
    mapsUrl:
      'https://www.google.com/maps/search/?api=1&query=155+Rue+de+Rome+13006+Marseille',
  },
  {
    name: 'Droguy',
    badge: 'Point partenaire',
    address: '79 La Canebière',
    city: '13001 Marseille',
    delay: 'Prêt sous 24h · Gratuit',
    mapsUrl:
      'https://www.google.com/maps/search/?api=1&query=79+La+Canebi%C3%A8re+13001+Marseille',
  },
] as const;

export function ClickCollectSection() {
  return (
    <section className="border-t border-border bg-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-20">
        <div className="overflow-hidden rounded-3xl border border-border bg-[#F4F7FB] p-5 sm:p-8 lg:p-10">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full bg-prime-yellow px-3.5 py-1 text-xs font-semibold text-ink">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  className="h-3.5 w-3.5"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"
                  />
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1 1 15 0Z"
                  />
                </svg>
                <span>Click &amp; Collect gratuit · Marseille</span>
              </div>

              <h2 className="mt-3 font-display text-[22px] leading-tight font-semibold tracking-[-0.02em] text-ink sm:text-[30px]">
                Commandez en ligne, retirez gratuitement en boutique
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                Sélectionnez le retrait en magasin lors du paiement : nous
                préparons votre commande sous 24h dans l’une de nos 2 adresses à
                Marseille.
              </p>
            </div>

            <Link
              to="/collections"
              className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-full bg-ink px-6 text-sm font-semibold text-white transition-colors hover:bg-prime-blue-text"
            >
              Commander maintenant →
            </Link>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-3.5 sm:grid-cols-2 sm:gap-5">
            {PICKUP_STORES.map((store) => (
              <div
                key={store.name}
                className="flex flex-col justify-between rounded-2xl border border-border bg-white p-5 transition-shadow hover:shadow-[var(--shadow-card-hover)]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 font-display text-base font-semibold text-ink">
                      <span
                        className="h-2.5 w-2.5 rounded-full bg-success"
                        aria-hidden="true"
                      />
                      {store.name}
                    </span>
                    <span className="rounded-full bg-surface-subtle px-2.5 py-0.5 text-[11px] font-medium text-ink-secondary">
                      {store.badge}
                    </span>
                  </div>

                  <p className="mt-2.5 text-sm font-medium text-ink">
                    {store.address}
                  </p>
                  <p className="text-xs text-ink-secondary">{store.city}</p>
                </div>

                <div className="mt-4 flex items-center justify-between gap-3 border-t border-border/70 pt-3.5">
                  <span className="text-xs font-semibold text-prime-blue-text">
                    {store.delay}
                  </span>
                  <a
                    href={store.mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-9 items-center text-xs font-semibold text-ink underline-offset-4 hover:text-prime-blue-text hover:underline"
                  >
                    Itinéraire Maps ↗
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
