import type {
  ReadonlyCustomerSessionManager,
  WritableCustomerSessionManager,
} from '@shopify/hydrogen/customer-account';

const COOKIE_NAME = '__pm_session';
const MAX_AGE_SECONDS = 60 * 60 * 24 * 14; // 14 jours

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(input: string): Uint8Array<ArrayBuffer> {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  const binary = atob(padded + '='.repeat(padLen));
  const buffer = new ArrayBuffer(binary.length);
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function deriveAesKey(secret: string): Promise<CryptoKey> {
  const data = new TextEncoder().encode(secret || 'prime-market-fallback-key');
  const hash = await crypto.subtle.digest('SHA-256', data);
  return crypto.subtle.importKey('raw', hash, {name: 'AES-GCM'}, false, [
    'encrypt',
    'decrypt',
  ]);
}

async function encryptPayload(
  data: Record<string, unknown>,
  secret: string,
): Promise<string> {
  const key = await deriveAesKey(secret);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const plaintext = new TextEncoder().encode(JSON.stringify(data));
  const ciphertext = await crypto.subtle.encrypt(
    {name: 'AES-GCM', iv},
    key,
    plaintext,
  );
  const combined = new Uint8Array(iv.length + ciphertext.byteLength);
  combined.set(iv, 0);
  combined.set(new Uint8Array(ciphertext), iv.length);
  return toBase64Url(combined);
}

async function decryptPayload(
  token: string,
  secret: string,
): Promise<Record<string, unknown>> {
  try {
    const combined = fromBase64Url(token);
    if (combined.length <= 12) return {};
    const iv = combined.slice(0, 12);
    const ciphertext = combined.slice(12);
    const key = await deriveAesKey(secret);
    const decrypted = await crypto.subtle.decrypt(
      {name: 'AES-GCM', iv},
      key,
      ciphertext,
    );
    const parsed = JSON.parse(new TextDecoder().decode(decrypted));
    return parsed && typeof parsed === 'object'
      ? (parsed as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
}

function readCookie(cookieHeader: string | null, name: string): string | null {
  if (!cookieHeader) return null;
  const parts = cookieHeader.split(';');
  for (const part of parts) {
    const eqIndex = part.indexOf('=');
    if (eqIndex === -1) continue;
    const key = part.slice(0, eqIndex).trim();
    if (key === name) {
      return decodeURIComponent(part.slice(eqIndex + 1).trim());
    }
  }
  return null;
}

export interface PrimeSessionBundle {
  writable: WritableCustomerSessionManager;
  readonly: ReadonlyCustomerSessionManager;
  hasPendingChanges(): boolean;
}

/**
 * Gestionnaire de session chiffré (Web Crypto AES-GCM, 100 % compatible Oxygen Worker).
 */
export async function createCookieSessionManager(
  request: Request,
  secret: string,
): Promise<PrimeSessionBundle> {
  const url = new URL(request.url);
  const origin = url.origin;
  const isHttps = url.protocol === 'https:';
  const rawCookie = readCookie(request.headers.get('Cookie'), COOKIE_NAME);
  const store: Record<string, unknown> = rawCookie
    ? await decryptPayload(rawCookie, secret)
    : {};

  let dirty = false;

  const readonly: ReadonlyCustomerSessionManager = {
    getSessionItem(key: string) {
      return store[key];
    },
  };

  const writable: WritableCustomerSessionManager = {
    getSessionOrigin() {
      return origin;
    },
    getSessionItem(key: string) {
      return store[key];
    },
    setSessionItem(key: string, value: unknown) {
      store[key] = value;
      dirty = true;
    },
    removeSessionItem(key: string) {
      if (key in store) {
        delete store[key];
        dirty = true;
      }
    },
    async commit() {
      if (!dirty) return;
      dirty = false;
      const keys = Object.keys(store);
      const secureFlag = isHttps ? '; Secure' : '';
      if (keys.length === 0) {
        return {
          'Set-Cookie': `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secureFlag}`,
        };
      }
      const sealed = await encryptPayload(store, secret);
      return {
        'Set-Cookie': `${COOKIE_NAME}=${encodeURIComponent(sealed)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${MAX_AGE_SECONDS}${secureFlag}`,
      };
    },
  };

  return {
    writable,
    readonly,
    hasPendingChanges: () => dirty,
  };
}
