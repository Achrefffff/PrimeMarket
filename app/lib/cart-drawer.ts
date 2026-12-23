export const CART_DRAWER_ID = 'cart-drawer';
export const SEARCH_DIALOG_ID = 'search-dialog';
export const MOBILE_MENU_ID = 'mobile-menu-drawer';

const STANDARD_ACTIONS_READY_EVENT = 'DOMContentLoaded';

let openCartActionConfigured = false;
let openCartActionRetryQueued = false;

function getDialogById(id: string): HTMLDialogElement | null {
  if (typeof document === 'undefined') return null;
  const el = document.getElementById(id);
  return el instanceof HTMLDialogElement ? el : null;
}

export function openCartDrawer() {
  const drawer = getDialogById(CART_DRAWER_ID);
  if (!drawer || drawer.open) return;
  drawer.showModal();
}

export function closeCartDrawer() {
  getDialogById(CART_DRAWER_ID)?.close();
}

export function openSearchDialog() {
  const dialog = getDialogById(SEARCH_DIALOG_ID);
  if (!dialog || dialog.open) return;
  dialog.showModal();
}

export function closeSearchDialog() {
  getDialogById(SEARCH_DIALOG_ID)?.close();
}

export function openMobileMenu() {
  const drawer = getDialogById(MOBILE_MENU_ID);
  if (!drawer || drawer.open) return;
  drawer.showModal();
}

export function closeMobileMenu() {
  getDialogById(MOBILE_MENU_ID)?.close();
}

function configureOpenCartActionNow(): boolean {
  const openCart =
    typeof window !== 'undefined'
      ? window.Shopify?.actions?.openCart
      : undefined;
  if (!openCart) return false;

  openCart.configure({
    handler: async () => {
      openCartDrawer();
    },
  });
  openCartActionConfigured = true;
  return true;
}

export function configureOpenCartAction() {
  if (typeof document === 'undefined' || openCartActionConfigured) return;
  if (configureOpenCartActionNow()) return;
  if (openCartActionRetryQueued || document.readyState !== 'loading') return;

  openCartActionRetryQueued = true;
  document.addEventListener(
    STANDARD_ACTIONS_READY_EVENT,
    () => {
      openCartActionRetryQueued = false;
      configureOpenCartAction();
    },
    {once: true},
  );
}

configureOpenCartAction();
