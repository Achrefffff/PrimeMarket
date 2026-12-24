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
import {useEffect, useRef, useState} from 'react';
import {Link, useNavigate} from 'react-router';
import type {PrimePredictiveSearchHandlers} from '~/lib/cart-handlers';
import {formatPrice, shopifyImageUrl} from '~/lib/format';
import {routeTemplates} from '~/lib/routes';

type SearchData =
  PredictiveSearchDataFromHandlers<PrimePredictiveSearchHandlers>;

interface InlinePredictiveSearchProps {
  autoFocus?: boolean;
  onClose?: () => void;
  className?: string;
}

export function InlinePredictiveSearch(props: InlinePredictiveSearchProps) {
  return (
    <PredictiveSearchProvider limit={6} debounceInMs={180}>
      <InlinePredictiveSearchInner {...props} />
    </PredictiveSearchProvider>
  );
}

function InlinePredictiveSearchInner({
  autoFocus = false,
  onClose,
  className = '',
}: InlinePredictiveSearchProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [focused, setFocused] = useState(false);

  const navigate = useNavigate();
  const {status, result, error, term} = usePredictiveSearch<SearchData>();
  const {clear} = usePredictiveSearchActions();
  const {formProps, register} = usePredictiveSearchForm();

  useEffect(() => {
    if (autoFocus) {
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [autoFocus]);

  useEffect(() => {
    if (!focused) return;
    const onPointerDown = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setFocused(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setFocused(false);
        inputRef.current?.blur();
        onClose?.();
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [focused, onClose]);

  const dismiss = () => {
    setFocused(false);
    onClose?.();
  };

  const handleNavigate = (url: string) => {
    dismiss();
    return navigate(url);
  };

  const trimmedTerm = term.trim();
  const showDropdown = focused && trimmedTerm.length > 0;
  const products = result.items.products;
  const collections = result.items.collections;
  const queries = result.items.queries;
  const allResultsUrl = trimmedTerm
    ? getSearchResultUrl({baseUrl: '/search', term: trimmedTerm})
    : '/search';

  const registeredQuery = register('query', {
    placeholder: 'Rechercher un squishy, parfum, valise, cuisine…',
    'aria-label': 'Rechercher dans le catalogue',
  });

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <form
        {...formProps({onNavigate: handleNavigate})}
        className={`flex h-11 w-full items-center rounded-full border bg-surface-subtle/80 pr-1.5 pl-4 transition-all ${
          focused
            ? 'border-prime-blue bg-white shadow-sm'
            : 'border-border-strong hover:border-prime-blue/70 hover:bg-white'
        }`}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.75}
          className={`h-4 w-4 shrink-0 transition-colors ${
            focused ? 'text-prime-blue-text' : 'text-ink-muted'
          }`}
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
          {...registeredQuery}
          onFocus={() => setFocused(true)}
          className="h-full min-w-0 flex-1 border-0 bg-transparent px-2.5 text-sm text-ink placeholder:text-ink-muted focus:outline-none"
        />

        {trimmedTerm ? (
          <button
            type="button"
            onClick={() => {
              clear();
              inputRef.current?.focus();
            }}
            aria-label="Effacer la recherche"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-surface-subtle hover:text-ink"
          >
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
                d="M6 18 18 6M6 6l12 12"
              />
            </svg>
          </button>
        ) : null}

        <button
          type="submit"
          className="ml-1 inline-flex h-8 shrink-0 items-center rounded-full bg-prime-blue-soft px-3.5 text-xs font-semibold text-prime-blue-text transition-colors hover:bg-prime-blue hover:text-white"
        >
          Rechercher
        </button>
      </form>

      {/* Menu déroulant de résultats en direct (sans modal, sans flou) */}
      {showDropdown ? (
        <div
          role="region"
          aria-label="Résultats instantanés"
          className="absolute inset-x-0 top-[calc(100%+8px)] z-50 max-h-[70dvh] overflow-y-auto rounded-2xl border border-border bg-white p-4 shadow-[0_18px_48px_rgba(11,31,58,0.14)]"
        >
          {error ? (
            <p
              role="alert"
              className="rounded-xl bg-danger/5 p-3 text-xs text-danger"
            >
              Impossible d’effectuer la recherche pour le moment.
            </p>
          ) : status === 'loading' && result.total === 0 ? (
            <div
              className="space-y-2.5 py-1"
              role="status"
              aria-label="Recherche en cours"
            >
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="flex items-center gap-3 rounded-xl bg-surface-subtle p-2"
                >
                  <div className="h-12 w-12 animate-pulse rounded-lg bg-surface-muted" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3 w-2/3 animate-pulse rounded bg-surface-muted" />
                    <div className="h-2.5 w-1/4 animate-pulse rounded bg-surface-muted" />
                  </div>
                </div>
              ))}
            </div>
          ) : result.total === 0 && status !== 'loading' ? (
            <div className="py-5 text-center">
              <p className="text-sm font-medium text-ink">
                Aucun résultat pour « {trimmedTerm} »
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                Essayez un terme plus court (ex. squishy, parfum, valise).
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Suggestions */}
              {queries.length > 0 ? (
                <div>
                  <p className="mb-1.5 text-[11px] font-semibold tracking-[0.12em] text-ink-muted uppercase">
                    Suggestions
                  </p>
                  <div className="flex flex-wrap gap-1.5">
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
                          className="inline-flex min-h-9 items-center rounded-full border border-border bg-surface-subtle px-3 text-xs font-medium text-ink transition-colors hover:border-prime-blue-text hover:text-prime-blue-text"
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
                  <p className="mb-1.5 text-[11px] font-semibold tracking-[0.12em] text-ink-muted uppercase">
                    Collections
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {collections.map((col) => {
                      const url = getPredictiveSearchItemUrl(col, {
                        routes: routeTemplates,
                        term: result.term,
                      });
                      return (
                        <Link
                          key={col.id}
                          to={url}
                          onClick={dismiss}
                          className="inline-flex min-h-9 items-center rounded-full bg-prime-blue-soft px-3.5 text-xs font-semibold text-prime-blue-text transition-colors hover:bg-prime-blue/15"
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
                  <p className="mb-1.5 text-[11px] font-semibold tracking-[0.12em] text-ink-muted uppercase">
                    Produits
                  </p>
                  <ul className="divide-y divide-border/70">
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
                            onClick={dismiss}
                            className="flex min-h-14 items-center gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-surface-subtle"
                          >
                            <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-border bg-surface-subtle">
                              {img?.url ? (
                                <img
                                  src={shopifyImageUrl(img.url, 120)}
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
                                <p className="mt-0.5 text-xs font-semibold text-prime-blue-text tabular-nums">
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

              {/* Tous les résultats */}
              <div className="border-t border-border pt-3">
                <a
                  {...getSearchLinkProps(allResultsUrl, {
                    onNavigate: handleNavigate,
                  })}
                  className="flex min-h-10 w-full items-center justify-center rounded-full bg-ink px-4 text-xs font-semibold text-white transition-colors hover:bg-prime-blue-text"
                >
                  Voir tous les résultats pour « {trimmedTerm} »
                </a>
              </div>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
