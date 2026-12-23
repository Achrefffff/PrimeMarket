import {
  getPredictiveSearchItemUrl,
  getSearchLinkProps,
  getSearchResultUrl,
  type PredictiveSearchDataFromHandlers,
} from '@shopify/hydrogen';
import {
  PredictiveSearchProvider,
  usePredictiveSearch,
  usePredictiveSearchActions,
  usePredictiveSearchForm,
} from '@shopify/hydrogen/react';
import {useEffect, useRef} from 'react';
import {Link, useNavigate} from 'react-router';
import {closeSearchDialog, SEARCH_DIALOG_ID} from '~/lib/cart-drawer';
import type {PrimePredictiveSearchHandlers} from '~/lib/cart-handlers';
import {formatPrice, shopifyImageUrl} from '~/lib/format';
import {routeTemplates} from '~/lib/routes';

type SearchData =
  PredictiveSearchDataFromHandlers<PrimePredictiveSearchHandlers>;

export function PredictiveSearchDialog() {
  return (
    <PredictiveSearchProvider limit={6} debounceInMs={200}>
      <PredictiveSearchDialogInner />
    </PredictiveSearchProvider>
  );
}

function PredictiveSearchDialogInner() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const pointerDownOnBackdrop = useRef(false);

  const navigate = useNavigate();
  const {status, result, error, term} = usePredictiveSearch<SearchData>();
  const {clear} = usePredictiveSearchActions();
  const {formProps, register} = usePredictiveSearchForm();

  // Auto-focus input when opened; clear stale results when closed
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      clear();
    };
    const observer = new MutationObserver(() => {
      if (dialog.open) {
        requestAnimationFrame(() => inputRef.current?.focus());
      }
    });
    dialog.addEventListener('close', handleClose);
    observer.observe(dialog, {attributes: true, attributeFilter: ['open']});
    return () => {
      dialog.removeEventListener('close', handleClose);
      observer.disconnect();
    };
  }, [clear]);

  const handleNavigate = (url: string) => {
    closeSearchDialog();
    return navigate(url);
  };

  const trimmedTerm = term.trim();
  const products = result.items.products;
  const collections = result.items.collections;
  const queries = result.items.queries;
  const allResultsUrl = trimmedTerm
    ? getSearchResultUrl({baseUrl: '/search', term: trimmedTerm})
    : '/search';

  return (
    <dialog
      ref={dialogRef}
      id={SEARCH_DIALOG_ID}
      aria-labelledby="predictive-search-title"
      closedby="any"
      onPointerDown={(e) => {
        pointerDownOnBackdrop.current = e.target === dialogRef.current;
      }}
      onClick={(e) => {
        if (pointerDownOnBackdrop.current && e.target === dialogRef.current) {
          closeSearchDialog();
        }
        pointerDownOnBackdrop.current = false;
      }}
      className="pm-modal"
    >
      <h2 id="predictive-search-title" className="sr-only">
        Rechercher dans Prime Market
      </h2>

      {/* Champ de recherche natif GET /search */}
      <form
        {...formProps({onNavigate: handleNavigate})}
        className="flex items-center gap-2 border-b border-border px-4 py-3 sm:px-5"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.75}
          className="h-5 w-5 shrink-0 text-ink-muted"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="m21 21-4.35-4.35M17 11a6 6 0 1 1-12 0 6 6 0 0 1 12 0Z"
          />
        </svg>

        <input
          ref={inputRef}
          {...register('query', {
            placeholder: 'Rechercher un produit, une collection…',
            'aria-label': 'Rechercher dans le catalogue',
          })}
          className="min-h-11 flex-1 border-0 bg-transparent text-base text-ink placeholder:text-ink-muted focus:outline-none"
        />

        {trimmedTerm ? (
          <button
            type="button"
            onClick={() => {
              clear();
              inputRef.current?.focus();
            }}
            className="inline-flex min-h-11 items-center px-2.5 text-xs font-medium text-ink-muted hover:text-ink"
          >
            Effacer
          </button>
        ) : null}

        <button
          type="button"
          onClick={closeSearchDialog}
          aria-label="Fermer la recherche"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink-secondary transition-colors hover:bg-surface-subtle hover:text-ink"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.75}
            className="h-5 w-5"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M6 18 18 6M6 6l12 12"
            />
          </svg>
        </button>
      </form>

      {/* Résultats prédictifs */}
      <div className="max-h-[70dvh] overflow-y-auto px-4 py-4 sm:px-5">
        {error ? (
          <p role="alert" className="rounded-xl bg-danger/5 p-3 text-sm text-danger">
            Impossible d’effectuer la recherche pour le moment.
          </p>
        ) : null}

        {!trimmedTerm ? (
          <div className="py-4 text-center text-sm text-ink-muted">
            Tapez un mot-clé (ex. parfum, valise, gourde, cuisine, Noël…)
          </div>
        ) : status === 'loading' && result.total === 0 ? (
          <div className="space-y-3 py-2" role="status" aria-label="Recherche en cours">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="flex items-center gap-3 rounded-xl bg-surface-subtle p-2.5"
              >
                <div className="h-14 w-14 animate-pulse rounded-lg bg-surface-muted" />
                <div className="flex-1 space-y-2">
                  <div className="h-3.5 w-2/3 animate-pulse rounded bg-surface-muted" />
                  <div className="h-3 w-1/4 animate-pulse rounded bg-surface-muted" />
                </div>
              </div>
            ))}
          </div>
        ) : result.total === 0 && status !== 'loading' ? (
          <div className="py-8 text-center">
            <p className="text-sm font-medium text-ink">
              Aucun résultat pour « {trimmedTerm} »
            </p>
            <p className="mt-1 text-xs text-ink-muted">
              Essayez un terme plus court ou explorez nos collections.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {/* Suggestions de requêtes */}
            {queries.length > 0 ? (
              <div>
                <p className="mb-2 text-[11px] font-semibold tracking-[0.14em] text-ink-muted uppercase">
                  Suggestions
                </p>
                <div className="flex flex-wrap gap-2">
                  {queries.map((q) => {
                    const url = getPredictiveSearchItemUrl(q, {
                      routes: routeTemplates,
                    });
                    return (
                      <a
                        key={q.text}
                        {...getSearchLinkProps(url, {
                          onNavigate: handleNavigate,
                        })}
                        className="inline-flex min-h-11 items-center rounded-full border border-border bg-surface-subtle px-3.5 text-sm text-ink transition-colors hover:border-prime-blue-text hover:text-prime-blue-text"
                      >
                        {q.text}
                      </a>
                    );
                  })}
                </div>
              </div>
            ) : null}

            {/* Collections */}
            {collections.length > 0 ? (
              <div>
                <p className="mb-2 text-[11px] font-semibold tracking-[0.14em] text-ink-muted uppercase">
                  Collections
                </p>
                <div className="flex flex-wrap gap-2">
                  {collections.map((col) => {
                    const url = getPredictiveSearchItemUrl(col, {
                      routes: routeTemplates,
                      term: result.term,
                    });
                    return (
                      <Link
                        key={col.id}
                        to={url}
                        onClick={closeSearchDialog}
                        className="inline-flex min-h-11 items-center rounded-full bg-prime-blue-soft px-4 text-sm font-medium text-prime-blue-text transition-colors hover:bg-prime-blue/15"
                      >
                        {col.title}
                      </Link>
                    );
                  })}
                </div>
              </div>
            ) : null}

            {/* Produits */}
            {products.length > 0 ? (
              <div>
                <p className="mb-2 text-[11px] font-semibold tracking-[0.14em] text-ink-muted uppercase">
                  Produits
                </p>
                <ul className="divide-y divide-border">
                  {products.map((product) => {
                    const url = getPredictiveSearchItemUrl(product, {
                      routes: routeTemplates,
                      term: result.term,
                    });
                    const variant = product.selectedOrFirstAvailableVariant;
                    const img = variant?.image;
                    return (
                      <li key={product.id}>
                        <Link
                          to={url}
                          onClick={closeSearchDialog}
                          className="flex min-h-16 items-center gap-3.5 py-2.5 transition-colors hover:bg-surface-subtle/80"
                        >
                          <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-border bg-surface-subtle">
                            {img?.url ? (
                              <img
                                src={shopifyImageUrl(img.url, 160)}
                                alt={img.altText || product.title}
                                className="h-full w-full object-contain p-1"
                              />
                            ) : null}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="line-clamp-1 text-sm font-medium text-ink">
                              {product.title}
                            </p>
                            {variant?.price ? (
                              <p className="mt-0.5 text-sm font-semibold text-prime-blue-text tabular-nums">
                                {formatPrice(variant.price)}
                              </p>
                            ) : null}
                          </div>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ) : null}

            {/* Voir tous les résultats */}
            <div className="border-t border-border pt-3">
              <a
                {...getSearchLinkProps(allResultsUrl, {
                  onNavigate: handleNavigate,
                })}
                className="flex min-h-11 w-full items-center justify-center rounded-full bg-ink px-5 text-sm font-semibold text-white transition-colors hover:bg-prime-blue-text"
              >
                Voir tous les résultats pour « {trimmedTerm} »
              </a>
            </div>
          </div>
        )}
      </div>
    </dialog>
  );
}
