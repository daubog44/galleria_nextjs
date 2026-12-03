// Shared access to the back office: what a secret link may open, and the signed cookie it leaves.
// Web Crypto only, so the proxy can check the cookie without touching the database.

export const shareScopes = {
    all: { label: 'Tutto il pannello', home: '/admin', prefixes: ['/admin'] },
    paintings: { label: 'Quadri (tutto, catalogo compreso)', home: '/admin/paintings', prefixes: ['/admin/paintings'] },
    catalogo: { label: 'Completa catalogo (misure, stato, prezzi, SEO)', home: '/admin/paintings/catalogo', prefixes: ['/admin/paintings/catalogo'] },
    biography: { label: 'Biografia', home: '/admin/biography', prefixes: ['/admin/biography'] },
    reviews: { label: 'Testi e articoli', home: '/admin/reviews', prefixes: ['/admin/reviews'] },
    press: { label: 'Rassegna stampa', home: '/admin/press', prefixes: ['/admin/press'] },
    aspetto: { label: 'Aspetto del sito', home: '/admin/aspetto', prefixes: ['/admin/aspetto'] },
    settings: { label: 'Contatti e icona del sito', home: '/admin/settings', prefixes: ['/admin/settings'] },
} as const;

export type ShareScope = keyof typeof shareScopes;
export const SHARE_COOKIE = 'admin_share';
// The cookie is re-issued from the link; each one lasts at most a day, and never past the link's expiry.
const COOKIE_DURATION = 24 * 60 * 60 * 1000;

// Pages only the owner opens with the password: managing links, password, backups and transfers.
const ownerOnly = ['/admin/condivisione'];

export function isShareScope(value: string): value is ShareScope {
    return Object.hasOwn(shareScopes, value);
}

export function pathAllowed(scope: ShareScope, pathname: string) {
    if (ownerOnly.some(path => pathname === path || pathname.startsWith(path + '/'))) return false;
    return shareScopes[scope].prefixes.some(prefix => pathname === prefix || pathname.startsWith(prefix + '/'));
}

async function key() {
    const secret = process.env.AUTH_SECRET;
    if (!secret) throw new Error('AUTH_SECRET is not defined');
    return crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}

const hex = (bytes: ArrayBuffer) => Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, '0')).join('');

export async function hashShareToken(token: string) {
    return hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token)));
}

export function newShareToken() {
    const bytes = crypto.getRandomValues(new Uint8Array(32));
    return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export async function createShareCookie(linkId: string, scope: ShareScope, linkExpiresAt: Date) {
    const expires = Math.min(Date.now() + COOKIE_DURATION, linkExpiresAt.getTime());
    const payload = `s1.${linkId}.${scope}.${expires}`;
    const signature = hex(await crypto.subtle.sign('HMAC', await key(), new TextEncoder().encode(`admin-share:${payload}`)));
    return { value: `${payload}.${signature}`, expires: new Date(expires) };
}

export async function readShareCookie(value: string | undefined) {
    if (!value || !process.env.AUTH_SECRET) return null;
    const parts = value.split('.');
    if (parts.length !== 5 || parts[0] !== 's1') return null;
    const [, linkId, scope, expiresText, signature] = parts;
    if (!/^[0-9a-f-]{36}$/.test(linkId) || !isShareScope(scope) || !/^\d+$/.test(expiresText) || !/^[0-9a-f]{64}$/.test(signature)) return null;
    const expires = Number(expiresText);
    if (expires < Date.now()) return null;
    const bytes = Uint8Array.from(signature.match(/../g)!, pair => parseInt(pair, 16));
    const valid = await crypto.subtle.verify('HMAC', await key(), bytes, new TextEncoder().encode(`admin-share:s1.${linkId}.${scope}.${expiresText}`));
    return valid ? { linkId, scope, expires } : null;
}
